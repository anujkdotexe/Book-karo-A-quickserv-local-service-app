package com.bookkaro.service;

import com.bookkaro.exception.ResourceNotFoundException;
import com.bookkaro.model.Payment;
import com.bookkaro.security.SecurityUtils;
import com.bookkaro.util.TtlCache;
import java.time.Duration;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import com.bookkaro.dto.AdminDashboardStats;
import com.bookkaro.dto.PlatformAnalyticsDto;
import com.bookkaro.exception.BadRequestException;
import com.bookkaro.exception.ConflictException;
import com.bookkaro.model.Booking;
import com.bookkaro.model.Refund;
import com.bookkaro.model.Service;
import com.bookkaro.model.User;
import com.bookkaro.model.Vendor;
import com.bookkaro.repository.BookingRepository;
import com.bookkaro.repository.CouponRepository;
import com.bookkaro.repository.PaymentRepository;
import com.bookkaro.repository.RefundRepository;
import com.bookkaro.repository.ReviewRepository;
import com.bookkaro.repository.ServiceRepository;
import com.bookkaro.repository.UserRepository;
import com.bookkaro.repository.VendorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminService {

    private final UserRepository userRepository;
    private final VendorRepository vendorRepository;
    private final ServiceRepository serviceRepository;
    private final BookingRepository bookingRepository;
    private final CouponRepository couponRepository;
    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final ReviewRepository reviewRepository;
    private final AuditLogService auditLogService;
    private final BookingService bookingService;
    private final com.bookkaro.repository.CartItemRepository cartItemRepository;

    private final TtlCache<PlatformAnalyticsDto> platformAnalyticsCache = new TtlCache<>(Duration.ofMinutes(2));

    /**
     * Get admin dashboard statistics
     */
    public AdminDashboardStats getDashboardStats() {
        // Count totals - using efficient count queries instead of loading all data
        long totalUsers = userRepository.count();
        long totalVendors = vendorRepository.count();
        long totalServices = serviceRepository.count();
        long totalBookings = bookingRepository.count();
        long totalCoupons = couponRepository.count();
        
        // Count pending approvals - using database queries instead of loading all data
        long pendingVendors = vendorRepository.countByApprovalStatus(Vendor.ApprovalStatus.PENDING);
        long pendingServices = serviceRepository.countByApprovalStatus(Service.ApprovalStatus.PENDING);
        
        // Calculate revenue using database aggregation
        BigDecimal platformRevenue = bookingRepository.sumTotalAmountByStatus(Booking.BookingStatus.COMPLETED);
        if (platformRevenue == null) platformRevenue = BigDecimal.ZERO;
        platformRevenue = platformRevenue.subtract(refundedBetween(null, null));
        
        // Monthly revenue - sum of completed bookings CREATED this month (by created_at)
        // Using created_at instead of updated_at to capture bookings made this month
        LocalDateTime monthStart = LocalDateTime.now().withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0);
        LocalDateTime monthEnd = monthStart.plusMonths(1);
        BigDecimal monthlyRevenue = bookingRepository.sumTotalAmountByStatusAndCreatedAtBetween(
            Booking.BookingStatus.COMPLETED, monthStart, monthEnd);
        if (monthlyRevenue == null) monthlyRevenue = BigDecimal.ZERO;
        monthlyRevenue = monthlyRevenue.subtract(refundedBetween(monthStart, monthEnd));
        
        // Simplified user growth - just show current counts instead of historical data
        // to avoid loading all users into memory
        List<AdminDashboardStats.UserStats> userGrowth = new ArrayList<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        LocalDate today = LocalDate.now();
        
        // Just show today's stats - full historical would require database optimization
        long currentUsers = userRepository.countByRole(User.UserRole.USER);
        long currentVendors = userRepository.countByRole(User.UserRole.VENDOR);
        
        userGrowth.add(AdminDashboardStats.UserStats.builder()
            .date(today.format(formatter))
            .userCount(currentUsers)
            .vendorCount(currentVendors)
            .build());
        
        // Top vendors - get top 5 vendors by booking count
        // Calculate actual revenue and ratings for each vendor
        // OPTIMIZED: Use native query instead of loading all data
        List<AdminDashboardStats.VendorStats> topVendors = new ArrayList<>();
        List<Object[]> vendorResults = bookingRepository.findTopVendorsByRevenue(
            org.springframework.data.domain.PageRequest.of(0, 5)
        );
        
        for (Object[] row : vendorResults) {
            topVendors.add(AdminDashboardStats.VendorStats.builder()
                .vendorId((Long) row[0])
                .businessName((String) row[1])
                .city((String) row[2])
                .state((String) row[3])
                .totalBookings((Long) row[4])
                .totalRevenue((BigDecimal) row[5])
                .averageRating(row[6] != null ? ((BigDecimal) row[6]).doubleValue() : 0.0)
                .build());
        }
        
        // Top services - get top 5 services by revenue
        // OPTIMIZED: Use native query instead of loading all data
        List<AdminDashboardStats.ServiceStats> topServices = new ArrayList<>();
        List<Object[]> serviceResults = bookingRepository.findTopServicesByRevenue(
            org.springframework.data.domain.PageRequest.of(0, 5)
        );
        
        for (Object[] row : serviceResults) {
            topServices.add(AdminDashboardStats.ServiceStats.builder()
                .serviceId((Long) row[0])
                .serviceName((String) row[1])
                .vendorName((String) row[2])
                .bookingCount((Long) row[3])
                .revenue((BigDecimal) row[4])
                .averageRating(row[5] != null ? ((BigDecimal) row[5]).doubleValue() : 0.0)
                .build());
        }
        
        // Revenue data (last 7 days) - OPTIMIZED with database queries
        List<AdminDashboardStats.RevenueStats> revenueData = new ArrayList<>();
        Map<LocalDate, DayStats> week = dailyStats(today.minusDays(6), today.plusDays(1));
        for (int i = 6; i >= 0; i--) {
            LocalDate date = today.minusDays(i);
            DayStats day = week.getOrDefault(date, DayStats.EMPTY);
            revenueData.add(AdminDashboardStats.RevenueStats.builder()
                .date(date.format(formatter))
                .revenue(day.revenue())
                .bookings(day.count())
                .build());
        }
        
        // Payment statistics
        long totalPayments = paymentRepository.count();
        long successfulPayments = paymentRepository.countByPaymentStatus("SUCCESS");
        long failedPayments = paymentRepository.countByPaymentStatus("FAILED");
        long refundedPayments = paymentRepository.countByPaymentStatus("REFUNDED");
        
        // Refund statistics
        long pendingRefunds = refundRepository.countByStatus(Refund.RefundStatus.PENDING);
        BigDecimal totalRefundAmount = refundRepository.sumAmountByStatus(Refund.RefundStatus.COMPLETED);
        if (totalRefundAmount == null) totalRefundAmount = BigDecimal.ZERO;
        
        return AdminDashboardStats.builder()
            .totalUsers(totalUsers)
            .totalVendors(totalVendors)
            .totalServices(totalServices)
            .totalBookings(totalBookings)
            .totalCoupons(totalCoupons)
            .pendingVendorApprovals(pendingVendors)
            .pendingServiceApprovals(pendingServices)
            .platformRevenue(platformRevenue)
            .monthlyRevenue(monthlyRevenue)
            .totalPayments(totalPayments)
            .successfulPayments(successfulPayments)
            .failedPayments(failedPayments)
            .refundedPayments(refundedPayments)
            .pendingRefunds(pendingRefunds)
            .totalRefundAmount(totalRefundAmount)
            .userGrowth(userGrowth)
            .topVendors(topVendors)
            .topServices(topServices)
            .revenueData(revenueData)
            .build();
    }

    /**
     * Get comprehensive platform analytics with all metrics
     */
    public PlatformAnalyticsDto getPlatformAnalytics() {
        return platformAnalyticsCache.get("platform", this::buildPlatformAnalytics);
    }

    private PlatformAnalyticsDto buildPlatformAnalytics() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime startOfToday = now.toLocalDate().atStartOfDay();
        LocalDateTime startOfWeek = now.minusDays(7);
        // Calendar month, the same period the admin dashboard reports
        LocalDateTime startOfMonth = now.toLocalDate().withDayOfMonth(1).atStartOfDay();
        
        // USER ANALYTICS
        PlatformAnalyticsDto.UserAnalytics userAnalytics = calculateUserAnalytics(startOfToday, startOfWeek, startOfMonth);
        
        // VENDOR ANALYTICS
        PlatformAnalyticsDto.VendorAnalytics vendorAnalytics = calculateVendorAnalytics(startOfToday, startOfWeek, startOfMonth);
        
        // SERVICE ANALYTICS
        PlatformAnalyticsDto.ServiceAnalytics serviceAnalytics = calculateServiceAnalytics(now);
        
        // BOOKING ANALYTICS
        PlatformAnalyticsDto.BookingAnalytics bookingAnalytics = calculateBookingAnalytics(now);
        
        // REVENUE ANALYTICS
        PlatformAnalyticsDto.RevenueAnalytics revenueAnalytics = calculateRevenueAnalytics(startOfToday, startOfWeek, startOfMonth, now);
        
        // CUSTOMER EXPERIENCE ANALYTICS
        PlatformAnalyticsDto.CustomerExperienceAnalytics customerExperienceAnalytics = calculateCustomerExperienceAnalytics();
        
        return PlatformAnalyticsDto.builder()
                .userAnalytics(userAnalytics)
                .vendorAnalytics(vendorAnalytics)
                .serviceAnalytics(serviceAnalytics)
                .bookingAnalytics(bookingAnalytics)
                .revenueAnalytics(revenueAnalytics)
                .customerExperienceAnalytics(customerExperienceAnalytics)
                .build();
    }
    
    private PlatformAnalyticsDto.UserAnalytics calculateUserAnalytics(LocalDateTime startOfToday, LocalDateTime startOfWeek, LocalDateTime startOfMonth) {
        long totalUsers = userRepository.count();
        long newUsersToday = userRepository.countByCreatedAtAfter(startOfToday);
        long newUsersThisWeek = userRepository.countByCreatedAtAfter(startOfWeek);
        long newUsersThisMonth = userRepository.countByCreatedAtAfter(startOfMonth);
        long activeUsers = userRepository.countByLastLoginAfter(LocalDateTime.now().minusDays(30));
        
        // User segmentation by role
        long customers = userRepository.countByRole(User.UserRole.USER);
        long vendors = userRepository.countByRole(User.UserRole.VENDOR);
        long admins = userRepository.countByRole(User.UserRole.ADMIN);
        
        PlatformAnalyticsDto.UserSegmentation segmentation = PlatformAnalyticsDto.UserSegmentation.builder()
                .customers(customers)
                .vendors(vendors)
                .admins(admins)
                .build();
        
        // Calculate retention and churn (simplified)
        double retentionRate = totalUsers > 0 ? (activeUsers * 100.0 / totalUsers) : 0.0;
        double churnRate = 100.0 - retentionRate;
        
        return PlatformAnalyticsDto.UserAnalytics.builder()
                .totalUsers(totalUsers)
                .newUsersToday(newUsersToday)
                .newUsersThisWeek(newUsersThisWeek)
                .newUsersThisMonth(newUsersThisMonth)
                .activeUsers(activeUsers)
                .segmentation(segmentation)
                .retentionRate(Math.round(retentionRate * 100.0) / 100.0)
                .churnRate(Math.round(churnRate * 100.0) / 100.0)
                .build();
    }
    
    private PlatformAnalyticsDto.VendorAnalytics calculateVendorAnalytics(LocalDateTime startOfToday, LocalDateTime startOfWeek, LocalDateTime startOfMonth) {
        long totalVendors = vendorRepository.count();
        long newVendorsToday = vendorRepository.countByCreatedAtAfter(startOfToday);
        long newVendorsThisWeek = vendorRepository.countByCreatedAtAfter(startOfWeek);
        long newVendorsThisMonth = vendorRepository.countByCreatedAtAfter(startOfMonth);
        
        // Approval status breakdown
        long pendingVendors = vendorRepository.countByApprovalStatus(Vendor.ApprovalStatus.PENDING);
        long approvedVendors = vendorRepository.countByApprovalStatus(Vendor.ApprovalStatus.APPROVED);
        long rejectedVendors = vendorRepository.countByApprovalStatus(Vendor.ApprovalStatus.REJECTED);
        long suspendedVendors = vendorRepository.countByApprovalStatus(Vendor.ApprovalStatus.SUSPENDED);
        
        PlatformAnalyticsDto.VendorApprovalStatus approvalStatus = PlatformAnalyticsDto.VendorApprovalStatus.builder()
                .pending(pendingVendors)
                .approved(approvedVendors)
                .rejected(rejectedVendors)
                .suspended(suspendedVendors)
                .build();
        
        // Active vs inactive (vendors with at least one active service)
        long activeVendors = vendorRepository.countActiveVendors();
        long inactiveVendors = totalVendors - activeVendors;
        
        // Top vendors by revenue - Using actual booking data
        List<Object[]> topVendorRevenueData = bookingRepository.findTopVendorsByRevenue(PageRequest.of(0, 5));
        List<PlatformAnalyticsDto.TopVendor> topVendorsByRevenue = topVendorRevenueData.stream()
                .map(row -> {
                    // Defensive type casting to handle potential type mismatches
                    Long id = row[0] instanceof Number ? ((Number) row[0]).longValue() : Long.valueOf(row[0].toString());
                    String businessName = row[1] != null ? row[1].toString() : "";
                    BigDecimal revenue = row[5] instanceof BigDecimal ? (BigDecimal) row[5] : 
                                        (row[5] instanceof Number ? BigDecimal.valueOf(((Number) row[5]).doubleValue()) : BigDecimal.ZERO);
                    Long bookings = row[4] instanceof Number ? ((Number) row[4]).longValue() : Long.valueOf(row[4].toString());
                    Double rating = row[6] != null ? (row[6] instanceof Number ? ((Number) row[6]).doubleValue() : Double.valueOf(row[6].toString())) : 0.0;
                    
                    return PlatformAnalyticsDto.TopVendor.builder()
                            .id(id)
                            .businessName(businessName)
                            .vendorCode("") // Not available in query
                            .totalRevenue(revenue)
                            .totalBookings(bookings)
                            .averageRating(rating)
                            .build();
                })
                .collect(Collectors.toList());
        
        // Top vendors by bookings - Same query, different sorting handled by frontend
        List<PlatformAnalyticsDto.TopVendor> topVendorsByBookings = topVendorsByRevenue; // Reuse same data

        
        // Average vendor rating
        Double averageVendorRating = vendorRepository.findAverageRating();
        
        return PlatformAnalyticsDto.VendorAnalytics.builder()
                .totalVendors(totalVendors)
                .newVendorsToday(newVendorsToday)
                .newVendorsThisWeek(newVendorsThisWeek)
                .newVendorsThisMonth(newVendorsThisMonth)
                .approvalStatus(approvalStatus)
                .activeVendors(activeVendors)
                .inactiveVendors(inactiveVendors)
                .topVendorsByRevenue(topVendorsByRevenue)
                .topVendorsByBookings(topVendorsByBookings)
                .averageVendorRating(averageVendorRating != null ? Math.round(averageVendorRating * 100.0) / 100.0 : 0.0)
                .build();
    }
    
    private PlatformAnalyticsDto.ServiceAnalytics calculateServiceAnalytics(LocalDateTime now) {
        long totalServices = serviceRepository.count();
        long activeServices = serviceRepository.countByIsAvailableTrueAndApprovalStatus(Service.ApprovalStatus.APPROVED);
        long inactiveServices = totalServices - activeServices;
        long pendingApprovals = serviceRepository.countByApprovalStatus(Service.ApprovalStatus.PENDING);
        long rejectedServices = serviceRepository.countByApprovalStatus(Service.ApprovalStatus.REJECTED);
        
        // Bookings this month
        LocalDateTime startOfMonth = now.toLocalDate().withDayOfMonth(1).atStartOfDay();
        long bookingsThisMonth = bookingRepository.countByCreatedAtBetweenDates(startOfMonth, now);
        
        // Revenue this month
        BigDecimal revenueThisMonth = bookingRepository.sumTotalAmountByStatusAndCreatedAtBetweenDates(
                Booking.BookingStatus.COMPLETED, startOfMonth, now);
        if (revenueThisMonth == null) revenueThisMonth = BigDecimal.ZERO;
        revenueThisMonth = revenueThisMonth.subtract(refundedBetween(startOfMonth, now));
        
        // Top services by bookings/revenue - using actual booking data
        List<Object[]> topServicesData = bookingRepository.findTopServicesByRevenue(PageRequest.of(0, 5));
        List<PlatformAnalyticsDto.TopService> topServicesByBookings = topServicesData.stream()
                .map(row -> {
                    // Defensive type casting - query returns: serviceId, serviceName, vendorName, bookingCount, revenue, averageRating
                    Long id = row[0] instanceof Number ? ((Number) row[0]).longValue() : Long.valueOf(row[0].toString());
                    String serviceName = row[1] != null ? row[1].toString() : "";
                    String vendorName = row[2] != null ? row[2].toString() : "";
                    Long bookings = row[3] instanceof Number ? ((Number) row[3]).longValue() : Long.valueOf(row[3].toString());
                    BigDecimal revenue = row[4] instanceof BigDecimal ? (BigDecimal) row[4] : 
                                        (row[4] instanceof Number ? BigDecimal.valueOf(((Number) row[4]).doubleValue()) : BigDecimal.ZERO);
                    Double rating = row[5] != null ? (row[5] instanceof Number ? ((Number) row[5]).doubleValue() : Double.valueOf(row[5].toString())) : 0.0;
                    
                    return PlatformAnalyticsDto.TopService.builder()
                            .id(id)
                            .serviceName(serviceName)
                            .category("") // Not in query
                            .totalBookings(bookings)
                            .totalRevenue(revenue)
                            .averageRating(rating)
                            .vendorName(vendorName)
                            .build();
                })
                .collect(Collectors.toList());
        
        // Top services by revenue - reuse same data (sorted by revenue already)
        List<PlatformAnalyticsDto.TopService> topServicesByRevenue = topServicesByBookings;

        
        // Average service rating
        // Average of actual reviews: services nobody has rated do not count as zero
        Double averageServiceRating = reviewRepository.findAverageRating();
        
        // Completion rate
        long completedBookings = bookingRepository.countByStatus(Booking.BookingStatus.COMPLETED);
        long totalBookings = bookingRepository.count();
        double completionRate = totalBookings > 0 ? (completedBookings * 100.0 / totalBookings) : 0.0;
        
        return PlatformAnalyticsDto.ServiceAnalytics.builder()
                .totalServices(totalServices)
                .activeServices(activeServices)
                .inactiveServices(inactiveServices)
                .pendingApprovals(pendingApprovals)
                .rejectedServices(rejectedServices)
                .bookingsThisMonth(bookingsThisMonth)
                .revenueThisMonth(revenueThisMonth)
                .topServicesByBookings(topServicesByBookings)
                .topServicesByRevenue(topServicesByRevenue)
                .averageServiceRating(averageServiceRating != null ? Math.round(averageServiceRating * 100.0) / 100.0 : 0.0)
                .completionRate(Math.round(completionRate * 100.0) / 100.0)
                .build();
    }
    
    private PlatformAnalyticsDto.BookingAnalytics calculateBookingAnalytics(LocalDateTime now) {
        long totalBookings = bookingRepository.count();
        
        // Status breakdown
        long pending = bookingRepository.countByStatus(Booking.BookingStatus.PENDING);
        long confirmed = bookingRepository.countByStatus(Booking.BookingStatus.CONFIRMED);
        long completed = bookingRepository.countByStatus(Booking.BookingStatus.COMPLETED);
        long cancelled = bookingRepository.countByStatus(Booking.BookingStatus.CANCELLED);
        
        PlatformAnalyticsDto.BookingStatusBreakdown statusBreakdown = PlatformAnalyticsDto.BookingStatusBreakdown.builder()
                .pending(pending)
                .confirmed(confirmed)
                .completed(completed)
                .cancelled(cancelled)
                .inProgress(bookingRepository.countByStatus(Booking.BookingStatus.IN_PROGRESS))
                .noShow(bookingRepository.countByStatus(Booking.BookingStatus.NO_SHOW))
                .build();
        
        // Booking trends - last 30 days
        List<PlatformAnalyticsDto.TrendData> bookingTrends = new ArrayList<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM dd");
        LocalDate today = LocalDate.now();
        Map<LocalDate, DayStats> days = dailyStats(today.minusDays(29), today.plusDays(1));
        for (int i = 29; i >= 0; i--) {
            LocalDate date = today.minusDays(i);
            DayStats day = days.getOrDefault(date, DayStats.EMPTY);
            bookingTrends.add(PlatformAnalyticsDto.TrendData.builder()
                    .date(date.format(formatter))
                    .count(day.count())
                    .value(day.revenue())
                    .build());
        }
        
        // Abandoned bookings (for now, we don't have this data, so returning 0)
        long abandonedBookings = 0L;
        
        // Cancellation rate
        double cancellationRate = totalBookings > 0 ? (cancelled * 100.0 / totalBookings) : 0.0;
        
        return PlatformAnalyticsDto.BookingAnalytics.builder()
                .totalBookings(totalBookings)
                .statusBreakdown(statusBreakdown)
                .bookingTrends(bookingTrends)
                .abandonedBookings(abandonedBookings)
                .cancellationRate(Math.round(cancellationRate * 100.0) / 100.0)
                .build();
    }
    
    private PlatformAnalyticsDto.RevenueAnalytics calculateRevenueAnalytics(LocalDateTime startOfToday, LocalDateTime startOfWeek, LocalDateTime startOfMonth, LocalDateTime now) {
        // Total revenue (all completed bookings)
        BigDecimal totalRevenue = bookingRepository.sumTotalAmountByStatus(Booking.BookingStatus.COMPLETED);
        if (totalRevenue == null) totalRevenue = BigDecimal.ZERO;
        totalRevenue = totalRevenue.subtract(refundedBetween(null, null));
        
        // Revenue today
        BigDecimal revenueToday = bookingRepository.sumTotalAmountByStatusAndCreatedAtBetweenDates(
                Booking.BookingStatus.COMPLETED, startOfToday, now);
        if (revenueToday == null) revenueToday = BigDecimal.ZERO;
        revenueToday = revenueToday.subtract(refundedBetween(startOfToday, now));
        
        // Revenue this week
        BigDecimal revenueThisWeek = bookingRepository.sumTotalAmountByStatusAndCreatedAtBetweenDates(
                Booking.BookingStatus.COMPLETED, startOfWeek, now);
        if (revenueThisWeek == null) revenueThisWeek = BigDecimal.ZERO;
        revenueThisWeek = revenueThisWeek.subtract(refundedBetween(startOfWeek, now));
        
        // Revenue this month
        BigDecimal revenueThisMonth = bookingRepository.sumTotalAmountByStatusAndCreatedAtBetweenDates(
                Booking.BookingStatus.COMPLETED, startOfMonth, now);
        if (revenueThisMonth == null) revenueThisMonth = BigDecimal.ZERO;
        revenueThisMonth = revenueThisMonth.subtract(refundedBetween(startOfMonth, now));
        
        // Monthly revenue - last 12 months
        List<PlatformAnalyticsDto.TrendData> monthlyRevenue = new ArrayList<>();
        DateTimeFormatter monthFormatter = DateTimeFormatter.ofPattern("MMM yyyy");
        LocalDate thisMonth = LocalDate.now().withDayOfMonth(1);
        Map<YearMonth, DayStats> months = new HashMap<>();
        dailyStats(thisMonth.minusMonths(11), thisMonth.plusMonths(1)).forEach((date, stats) ->
                months.merge(YearMonth.from(date), stats, DayStats::plus));
        for (int i = 11; i >= 0; i--) {
            LocalDate monthStart = thisMonth.minusMonths(i);
            DayStats month = months.getOrDefault(YearMonth.from(monthStart), DayStats.EMPTY);
            monthlyRevenue.add(PlatformAnalyticsDto.TrendData.builder()
                    .date(monthStart.format(monthFormatter))
                    .count(month.count())
                    .value(month.revenue())
                    .build());
        }
        
        // Revenue by category
        List<PlatformAnalyticsDto.CategoryRevenue> revenueByCategory = serviceRepository.findRevenueByCategoryFromCompletedBookings()
                .stream()
                .map(result -> PlatformAnalyticsDto.CategoryRevenue.builder()
                        .category((String) result[0])
                        .revenue((BigDecimal) result[1])
                        .bookings(((Number) result[2]).longValue())
                        .build())
                .collect(Collectors.toList());
        
        // Vendors get the service price less any discount; the platform keeps the rest (the service fee)
        BigDecimal vendorPayout = bookingRepository.sumVendorAmountByStatus(Booking.BookingStatus.COMPLETED);
        vendorPayout = vendorPayout == null ? BigDecimal.ZERO : vendorPayout.min(totalRevenue);
        BigDecimal platformCommission = totalRevenue.subtract(vendorPayout);
        
        return PlatformAnalyticsDto.RevenueAnalytics.builder()
                .totalRevenue(totalRevenue)
                .revenueToday(revenueToday)
                .revenueThisWeek(revenueThisWeek)
                .revenueThisMonth(revenueThisMonth)
                .monthlyRevenue(monthlyRevenue)
                .revenueByCategory(revenueByCategory)
                .platformCommission(platformCommission.setScale(2, RoundingMode.HALF_UP))
                .vendorPayout(vendorPayout.setScale(2, RoundingMode.HALF_UP))
                .build();
    }
    
    private PlatformAnalyticsDto.CustomerExperienceAnalytics calculateCustomerExperienceAnalytics() {
        // Average rating across all reviews
        Double averageRating = reviewRepository.findAverageRating();
        
        // Rating distribution
        long fiveStar = reviewRepository.countByRating(5);
        long fourStar = reviewRepository.countByRating(4);
        long threeStar = reviewRepository.countByRating(3);
        long twoStar = reviewRepository.countByRating(2);
        long oneStar = reviewRepository.countByRating(1);
        
        PlatformAnalyticsDto.RatingDistribution ratingDistribution = PlatformAnalyticsDto.RatingDistribution.builder()
                .fiveStar(fiveStar)
                .fourStar(fourStar)
                .threeStar(threeStar)
                .twoStar(twoStar)
                .oneStar(oneStar)
                .build();
        
        // Top rated vendors - using actual review data
        List<PlatformAnalyticsDto.TopRated> topRatedVendors = List.of(); // Empty list for now

        
        // Top rated services
        List<PlatformAnalyticsDto.TopRated> topRatedServices = serviceRepository.findTopRatedServices(PageRequest.of(0, 5))
                .stream()
                .map(s -> PlatformAnalyticsDto.TopRated.builder()
                        .id(s.getId())
                        .name(s.getServiceName())
                        .rating(s.getAverageRating() != null ? s.getAverageRating().doubleValue() : 0.0)
                        .totalReviews(s.getTotalReviews())
                        .build())
                .collect(Collectors.toList());
        
        // Complaints (we don't have a complaints system yet, so returning 0)
        long totalComplaints = 0L;
        long resolvedComplaints = 0L;
        long pendingComplaints = 0L;
        
        // Average response time (we don't track this yet, so returning 0)
        double averageResponseTimeHours = 0.0;
        
        return PlatformAnalyticsDto.CustomerExperienceAnalytics.builder()
                .averageRating(averageRating != null ? Math.round(averageRating * 100.0) / 100.0 : 0.0)
                .ratingDistribution(ratingDistribution)
                .topRatedVendors(topRatedVendors)
                .topRatedServices(topRatedServices)
                .totalComplaints(totalComplaints)
                .resolvedComplaints(resolvedComplaints)
                .pendingComplaints(pendingComplaints)
                .averageResponseTimeHours(averageResponseTimeHours)
                .build();
    }

    /**
     * Get all users with pagination
     */
    public Page<User> getAllUsers(Pageable pageable) {
        return userRepository.findAll(pageable);
    }

    /**
     * Search users
     */
    public List<User> searchUsers(String query) {
        return userRepository.searchByNameOrEmail(query);
    }

    /**
     * Update user role
     */
    @Transactional
    public User updateUserRole(Long userId, User.UserRole newRole) {
        rejectSelf(userId, "You cannot change your own role");
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        
        User.UserRole oldRole = user.getRole();
        
        // Prevent invalid role transitions
        if (oldRole == User.UserRole.VENDOR && newRole != User.UserRole.VENDOR && user.getVendor() != null) {
            throw new ConflictException("Cannot change role from VENDOR to " + newRole + ". User has an active vendor account. Delete vendor account first.");
        }
        
        user.setRole(newRole);
        
        auditLogService.logAdmin("USER", userId, "ROLE_CHANGE",
                Map.of("userId", userId, "oldRole", oldRole.name(), "newRole", newRole.name()));
        
        return userRepository.save(user);
    }

    /**
     * Toggle user active status
     */
    @Transactional
    public User toggleUserStatus(Long userId) {
        rejectSelf(userId, "You cannot disable your own account");
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        boolean wasActive = Boolean.TRUE.equals(user.getIsActive());
        user.setIsActive(!wasActive);
        auditLogService.logUserStatusChange(userId, SecurityUtils.currentUserId(), !wasActive,
                wasActive ? "active" : "inactive");
        return userRepository.save(user);
    }

    /**
     * Delete user
     */
    @Transactional
    public void deleteUser(Long userId) {
        rejectSelf(userId, "You cannot delete your own account");
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        
        long activeBookings = bookingRepository.countByUserIdAndStatusIn(userId, ACTIVE_STATUSES);
        if (activeBookings > 0) {
            throw new ConflictException("Cannot delete user with " + activeBookings + " active booking(s). Cancel or complete bookings first.");
        }
        
        // Check if user is a vendor with services
        if (user.getRole() == User.UserRole.VENDOR && user.getVendor() != null) {
            long serviceCount = serviceRepository.findByVendorId(user.getVendor().getId()).size();
            if (serviceCount > 0) {
                throw new ConflictException("Cannot delete vendor user with " + serviceCount + " active service(s). Delete services first.");
            }
            user.getVendor().setIsActive(false);
            vendorRepository.save(user.getVendor());
        }
        
        // Soft delete: bookings, payments and reviews keep pointing at the account
        user.setIsActive(false);
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        userRepository.save(user);
        auditLogService.logAdmin("USER", userId, "DELETE", Map.of("email", user.getEmail()));
    }

    /**
     * Get all vendors, optionally filtered by approval status
     */
    public Page<Vendor> getAllVendors(String status, Pageable pageable) {
        if (status == null || status.isEmpty()) {
            return vendorRepository.findAll(pageable);
        }
        return vendorRepository.findByApprovalStatus(Vendor.ApprovalStatus.valueOf(status), pageable);
    }

    public Map<String, Long> getVendorCounts() {
        Map<String, Long> counts = new LinkedHashMap<>();
        counts.put("ALL", vendorRepository.count());
        for (Vendor.ApprovalStatus status : Vendor.ApprovalStatus.values()) {
            counts.put(status.name(), vendorRepository.countByApprovalStatus(status));
        }
        return counts;
    }

    public Map<String, Long> getBookingCounts() {
        Map<String, Long> counts = new LinkedHashMap<>();
        counts.put("ALL", 0L);
        for (Booking.BookingStatus status : Booking.BookingStatus.values()) {
            counts.put(status.name(), 0L);
        }
        for (Object[] row : bookingRepository.countGroupedByStatus()) {
            long count = (Long) row[1];
            counts.put(row[0].toString(), count);
            counts.merge("ALL", count, Long::sum);
        }
        return counts;
    }

    /**
     * Get pending vendor approvals
     */
    public List<Vendor> getPendingVendors() {
        return vendorRepository.findByApprovalStatus(Vendor.ApprovalStatus.PENDING);
    }

    /**
     * Approve vendor (with optional admin note/reason)
     */
    @Transactional
    public Vendor approveVendor(Long vendorId, String reason) {
        Vendor vendor = findVendor(vendorId);
        String previousStatus = String.valueOf(vendor.getApprovalStatus());
        vendor.setApprovalStatus(Vendor.ApprovalStatus.APPROVED);
        vendor.setIsVerified(true);
        vendor.setIsActive(true);
        vendor.setApprovalReason(reason); // Optional approval note
        grantVendorRole(vendor);
        auditLogService.logVendorApproval(vendorId, SecurityUtils.currentUserId(), "APPROVED", previousStatus, reason);
        return vendorRepository.save(vendor);
    }

    // Imported vendors may have no user account
    private void grantVendorRole(Vendor vendor) {
        User user = vendor.getUser();
        if (user != null) {
            user.addRole(User.UserRole.VENDOR);
            userRepository.save(user);
        }
    }

    /**
     * Reject vendor
     */
    @Transactional
    public Vendor rejectVendor(Long vendorId, String reason, Long adminId) {
        Vendor vendor = findVendor(vendorId);
        
        String previousStatus = String.valueOf(vendor.getApprovalStatus());
        vendor.setApprovalStatus(Vendor.ApprovalStatus.REJECTED);
        vendor.setRejectionReason(reason);
        vendor.setIsActive(false);
        
        Vendor saved = vendorRepository.save(vendor);
        
        auditLogService.logVendorApproval(vendorId, adminId, "REJECTED", previousStatus, reason);
        
        return saved;
    }

    /**
     * Suspend vendor
     */
    @Transactional
    public Vendor suspendVendor(Long vendorId, String reason, Long adminId) {
        Vendor vendor = findVendor(vendorId);
        
        vendor.setApprovalStatus(Vendor.ApprovalStatus.SUSPENDED);
        vendor.setRejectionReason(reason);
        vendor.setIsActive(false);
        
        // CASCADE: Deactivate all vendor services when suspended
        List<Service> vendorServices = serviceRepository.findByVendorId(vendor.getId());
        for (Service service : vendorServices) {
            service.setIsAvailable(false);
            serviceRepository.save(service);
        }
        
        Vendor saved = vendorRepository.save(vendor);
        
        auditLogService.logVendorSuspension(vendorId, adminId, reason);
        
        return saved;
    }

    /**
     * Reactivate vendor (from suspended or rejected state)
     */
    @Transactional
    public Vendor reactivateVendor(Long vendorId, Long adminId) {
        Vendor vendor = findVendor(vendorId);
        
        vendor.setApprovalStatus(Vendor.ApprovalStatus.APPROVED);
        vendor.setRejectionReason(null);
        vendor.setIsActive(true);
        vendor.setIsVerified(true);
        grantVendorRole(vendor);
        
        // Suspension took the services offline; bring the approved ones back
        for (Service service : serviceRepository.findByVendorId(vendor.getId())) {
            if (service.getApprovalStatus() == Service.ApprovalStatus.APPROVED) {
                service.setIsAvailable(true);
                serviceRepository.save(service);
            }
        }
        
        Vendor saved = vendorRepository.save(vendor);
        
        auditLogService.logVendorReactivation(vendorId, adminId);
        
        return saved;
    }

    /**
     * Get all services (with vendor eagerly loaded)
     */
    public Page<Service> getAllServices(Pageable pageable) {
        return serviceRepository.findAllForAdmin(pageable);
    }

    /**
     * Get pending service approvals (with vendor eagerly loaded)
     */
    public List<Service> getPendingServices() {
        return serviceRepository.findByApprovalStatusAndDeletedAtIsNull(Service.ApprovalStatus.PENDING);
    }

    /**
     * Approve service (with optional admin note/reason)
     */
    @Transactional
    public Service approveService(Long serviceId, String reason) {
        Service service = findService(serviceId);
        service.setApprovalStatus(Service.ApprovalStatus.APPROVED);
        service.setIsAvailable(true);
        service.setApprovalReason(reason); // Optional approval note
        auditLogService.logAdmin("SERVICE", serviceId, "APPROVE", Map.of("reason", reason != null ? reason : ""));
        return serviceRepository.save(service);
    }

    /**
     * Reject service
     */
    @Transactional
    public Service rejectService(Long serviceId, String reason) {
        Service service = findService(serviceId);
        service.setApprovalStatus(Service.ApprovalStatus.REJECTED);
        service.setApprovalReason(reason); // Rejection reason
        service.setIsAvailable(false);
        auditLogService.logAdmin("SERVICE", serviceId, "REJECT", Map.of("reason", reason != null ? reason : ""));
        return serviceRepository.save(service);
    }

    /**
     * Toggle service featured status
     */
    @Transactional
    public Service toggleServiceFeatured(Long serviceId) {
        Service service = findService(serviceId);
        service.setIsFeatured(!service.getIsFeatured());
        auditLogService.logAdmin("SERVICE", serviceId, "TOGGLE_FEATURED", Map.of("featured", service.getIsFeatured()));
        return serviceRepository.save(service);
    }

    /**
     * Delete service
     */
    @Transactional
    public void deleteService(Long serviceId) {
        Service service = findService(serviceId);
        
        long activeBookings = bookingRepository.countByServiceIdAndStatusIn(serviceId, ACTIVE_STATUSES);
        if (activeBookings > 0) {
            throw new ConflictException("Cannot delete service with " + activeBookings + " active booking(s). Cancel bookings first.");
        }
        
        auditLogService.logAdmin("SERVICE", serviceId, "DELETE", Map.of("serviceName", service.getServiceName()));
        // Soft delete: past bookings and reviews keep pointing at the service
        cartItemRepository.deleteByServiceId(serviceId);
        service.setIsAvailable(false);
        service.setDeletedAt(LocalDateTime.now());
        serviceRepository.save(service);
    }

    // ==================== BOOKING MANAGEMENT ====================

    /**
     * Get all bookings with optional status filter (with relationships eagerly loaded)
     */
    public Page<Booking> getAllBookings(String status, Pageable pageable) {
        if (status == null || status.isEmpty()) {
            return bookingRepository.findAllForAdmin(pageable);
        }
        return bookingRepository.findAllForAdminByStatus(Booking.BookingStatus.valueOf(status), pageable);
    }

    /**
     * Cancel booking (admin override). Uses the shared cancel path, then queues a full refund
     * of any captured payment for approval.
     */
    @Transactional
    public Booking cancelBooking(Long bookingId, String reason) {
        Booking booking = findBooking(bookingId);
        if (reason != null && !reason.isEmpty()) {
            String currentNotes = booking.getNotes() != null ? booking.getNotes() : "";
            booking.setNotes(currentNotes + "\nCancellation Reason (Admin): " + reason);
        }
        booking = bookingService.cancel(booking, SecurityUtils.currentUserId(), BookingService.Actor.ADMIN, reason);
        requestFullRefund(booking, reason);
        return booking;
    }

    private void requestFullRefund(Booking booking, String reason) {
        Payment payment = paymentRepository.findByBookingId(booking.getId()).orElse(null);
        if (payment == null || !"SUCCESS".equals(payment.getPaymentStatus())) {
            return; // nothing was collected
        }
        Refund refund = refundRepository.findByBookingId(booking.getId()).orElse(null);
        if (refund != null && refund.getStatus() == Refund.RefundStatus.COMPLETED) {
            return;
        }
        if (refund == null) {
            refund = new Refund();
            refund.setBooking(booking);
        }
        refund.setPayment(payment);
        refund.setAmount(payment.getAmount());
        String note = reason != null && !reason.isEmpty() ? "Cancelled by admin: " + reason : "Cancelled by admin";
        refund.setReason(note.length() > 500 ? note.substring(0, 500) : note);
        refund.setStatus(Refund.RefundStatus.PENDING);
        refund.setRequestedAt(LocalDateTime.now());
        refund.setProcessedAt(null);
        refundRepository.save(refund);
    }

    /**
     * Update booking status (admin override). Only valid transitions are allowed; use revert to reopen.
     */
    @Transactional
    public Booking updateBookingStatus(Long bookingId, String newStatus) {
        Booking.BookingStatus status = Booking.BookingStatus.valueOf(newStatus);
        if (status == Booking.BookingStatus.CANCELLED) {
            return cancelBooking(bookingId, null);
        }
        return bookingService.changeStatus(findBooking(bookingId), status,
                SecurityUtils.currentUserId(), BookingService.Actor.ADMIN, null);
    }

    /**
     * Revert completed booking to previous status (admin override)
     */
    @Transactional
    public Booking revertBooking(Long bookingId, String newStatus, String reason) {
        Booking booking = findBooking(bookingId);
        
        // Only allow reverting COMPLETED bookings
        if (booking.getStatus() != Booking.BookingStatus.COMPLETED) {
            throw new BadRequestException("Only completed bookings can be reverted");
        }
        
        // Validate target status
        Booking.BookingStatus targetStatus = Booking.BookingStatus.valueOf(newStatus);
        if (targetStatus != Booking.BookingStatus.CONFIRMED && 
            targetStatus != Booking.BookingStatus.PENDING) {
            throw new BadRequestException("Can only revert to CONFIRMED or PENDING status");
        }
        
        String oldStatus = booking.getStatus().toString();
        
        booking.setStatus(targetStatus);
        if (reason != null && !reason.isEmpty()) {
            String currentNotes = booking.getNotes() != null ? booking.getNotes() : "";
            booking.setNotes(currentNotes + "\nReverted by Admin: " + reason);
        }
        
        Booking savedBooking = bookingRepository.save(booking);
        
        auditLogService.logAdmin("BOOKING", bookingId, "REVERT", Map.of(
                "oldStatus", oldStatus, "status", newStatus, "revert_reason", reason != null ? reason : ""));
        
        return savedBooking;
    }

    private static final List<Booking.BookingStatus> ACTIVE_STATUSES =
            List.of(
            Booking.BookingStatus.PENDING, Booking.BookingStatus.CONFIRMED, Booking.BookingStatus.IN_PROGRESS);

    private void rejectSelf(Long userId, String message) {
        if (userId.equals(SecurityUtils.currentUserId())) {
            throw new BadRequestException(message);
        }
    }

    private Vendor findVendor(Long vendorId) {
        return vendorRepository.findById(vendorId)
            .orElseThrow(() -> new ResourceNotFoundException("Vendor not found"));
    }

    private Service findService(Long serviceId) {
        return serviceRepository.findByIdWithVendorAndCategory(serviceId)
            .filter(service -> service.getDeletedAt() == null)
            .orElseThrow(() -> new ResourceNotFoundException("Service not found"));
    }

    private Booking findBooking(Long bookingId) {
        return bookingRepository.findByIdWithDetails(bookingId)
            .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
    }

    private record DayStats(long count, BigDecimal revenue) {
        static final DayStats EMPTY = new DayStats(0, BigDecimal.ZERO);

        DayStats plus(DayStats other) {
            return new DayStats(count + other.count, revenue.add(other.revenue));
        }
    }

    /** Bookings created per day in [from, to), with revenue from the completed ones. One query. */
    private Map<LocalDate, DayStats> dailyStats(LocalDate from, LocalDate to) {
        Map<LocalDate, DayStats> result = new HashMap<>();
        for (Object[] row : bookingRepository.findCreatedStatusAndPrice(from.atStartOfDay(), to.atStartOfDay())) {
            BigDecimal revenue = row[1] == Booking.BookingStatus.COMPLETED && row[2] != null
                    ? (BigDecimal) row[2] : BigDecimal.ZERO;
            result.merge(((LocalDateTime) row[0]).toLocalDate(), new DayStats(1, revenue), DayStats::plus);
        }
        for (Object[] row : refundRepository.findRefundsOnCompletedBookings()) {
            LocalDate date = ((LocalDateTime) row[0]).toLocalDate();
            if (result.containsKey(date)) {
                result.merge(date, new DayStats(0, ((BigDecimal) row[1]).negate()), DayStats::plus);
            }
        }
        return result;
    }

    /** Money returned on completed bookings created in [from, to]; null bounds are open */
    private BigDecimal refundedBetween(LocalDateTime from, LocalDateTime to) {
        return refundRepository.findRefundsOnCompletedBookings().stream()
                .filter(row -> (from == null || !((LocalDateTime) row[0]).isBefore(from))
                        && (to == null || !((LocalDateTime) row[0]).isAfter(to)))
                .map(row -> (BigDecimal) row[1])
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
