package com.bookkaro.service;

import com.bookkaro.util.TtlCache;
import java.time.Duration;
import com.bookkaro.dto.AnalyticsDto;
import com.bookkaro.model.*;
import com.bookkaro.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class AnalyticsService {

    private final BookingRepository bookingRepository;
    private final ServiceRepository serviceRepository;
    private final UserRepository userRepository;
    private final VendorRepository vendorRepository;
    private final ReviewRepository reviewRepository;
    private final com.bookkaro.repository.RefundRepository refundRepository;

    private final TtlCache<AnalyticsDto> adminCache = new TtlCache<>(Duration.ofMinutes(2));

    /**
     * Get analytics for admin - platform-wide statistics
     */
    public AnalyticsDto getAdminAnalytics(int days) {
        return adminCache.get(String.valueOf(days), () -> buildAdminAnalytics(days));
    }

    private AnalyticsDto buildAdminAnalytics(int days) {
        // Overall Booking Statistics
        Long totalBookings = bookingRepository.count();
        Long completedBookings = bookingRepository.countByStatus(Booking.BookingStatus.COMPLETED);
        Long cancelledBookings = bookingRepository.countByStatus(Booking.BookingStatus.CANCELLED);
        Long pendingBookings = bookingRepository.countByStatus(Booking.BookingStatus.PENDING);
        
        // Revenue Calculations
        BigDecimal totalRevenue = calculateTotalRevenue();
        BigDecimal averageOrderValue = totalBookings > 0 
            ? totalRevenue.divide(BigDecimal.valueOf(totalBookings), 2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO;
        
        // Rates
        Double completionRate = totalBookings > 0 
            ? (completedBookings.doubleValue() / totalBookings.doubleValue()) * 100.0
            : 0.0;
        Double cancellationRate = totalBookings > 0 
            ? (cancelledBookings.doubleValue() / totalBookings.doubleValue()) * 100.0
            : 0.0;
        
        // Service Statistics
        Long totalServices = serviceRepository.count();
        Long activeServices = serviceRepository.countByIsAvailableTrueAndApprovalStatus(
                com.bookkaro.model.Service.ApprovalStatus.APPROVED);
        Double reviewAverage = reviewRepository.findAverageRating();
        double averageServiceRating = reviewAverage != null ? reviewAverage : 0.0;
        long reviewCount = reviewRepository.count();
        
        List<com.bookkaro.model.Service> allServices = serviceRepository.findAllForReports();
        Map<Long, ServiceTotals> totals = completedTotalsByService();
        Map<LocalDate, DayStats> daily = dailyStats(null, days);
        
        // User Statistics
        Long totalUsers = userRepository.countByRole(User.UserRole.USER);
        Long activeUsers = userRepository.countByRoleAndIsActiveTrue(User.UserRole.USER);
        Long totalVendors = vendorRepository.count();
        Long verifiedVendors = vendorRepository.countByIsVerifiedTrue();
        
        return AnalyticsDto.builder()
                .totalBookings(totalBookings)
                .completedBookings(completedBookings)
                .cancelledBookings(cancelledBookings)
                .pendingBookings(pendingBookings)
                .totalRevenue(totalRevenue)
                .averageOrderValue(averageOrderValue)
                .completionRate(Math.round(completionRate * 10.0) / 10.0)
                .cancellationRate(Math.round(cancellationRate * 10.0) / 10.0)
                .totalServices(totalServices)
                .activeServices(activeServices)
                .averageServiceRating(Math.round(averageServiceRating * 10.0) / 10.0)
                .totalReviews(reviewCount)
                .totalUsers(totalUsers)
                .activeUsers(activeUsers)
                .totalVendors(totalVendors)
                .verifiedVendors(verifiedVendors)
                .revenueOverTime(revenueOverTime(daily, days))
                .bookingsOverTime(bookingsOverTime(daily, days))
                .topServices(topServices(allServices, totals, 10))
                .topVendors(topVendors(allServices, totals, 10))
                .categoryStats(categoryStats(allServices, totals))
                .recentActivities(getRecentActivities(20))
                .build();
    }

    /**
     * Get analytics for a specific vendor
     */
    public AnalyticsDto getVendorAnalytics(Long vendorId, int days) {
        // Get vendor's services
        // Includes deleted services, so their past earnings stay in the figures
        List<com.bookkaro.model.Service> vendorServices = serviceRepository.findAllByVendorId(vendorId);
        List<Long> serviceIds = vendorServices.stream()
                .map(com.bookkaro.model.Service::getId)
                .collect(Collectors.toList());
        
        if (serviceIds.isEmpty()) {
            return getEmptyAnalytics();
        }
        
        // Every figure below covers the bookings made in the selected period
        LocalDateTime since = LocalDate.now().minusDays(days - 1L).atStartOfDay();
        long total = 0, completed = 0, cancelled = 0, pending = 0;
        Map<Long, ServiceTotals> totals = new HashMap<>();
        for (Object[] row : bookingRepository.findForVendorSince(serviceIds, since)) {
            Booking.BookingStatus status = (Booking.BookingStatus) row[1];
            total++;
            if (status == Booking.BookingStatus.CANCELLED) cancelled++;
            if (status == Booking.BookingStatus.PENDING) pending++;
            if (status == Booking.BookingStatus.COMPLETED) {
                completed++;
                totals.merge((Long) row[3],
                        new ServiceTotals(1, row[2] != null ? (BigDecimal) row[2] : BigDecimal.ZERO), ServiceTotals::plus);
            }
        }
        Long totalBookings = total;
        Long completedBookings = completed;
        Long cancelledBookings = cancelled;
        Long pendingBookings = pending;
        
        // Revenue Calculations
        BigDecimal totalRevenue = totals.values().stream()
                .map(ServiceTotals::revenue)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        Map<LocalDate, DayStats> daily = dailyStats(serviceIds, days);
        BigDecimal averageOrderValue = completedBookings > 0 
            ? totalRevenue.divide(BigDecimal.valueOf(completedBookings), 2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO;
        
        // Rates
        Double completionRate = totalBookings > 0 
            ? (completedBookings.doubleValue() / totalBookings.doubleValue()) * 100.0
            : 0.0;
        Double cancellationRate = totalBookings > 0 
            ? (cancelledBookings.doubleValue() / totalBookings.doubleValue()) * 100.0
            : 0.0;
        
        // Service Statistics
        Long totalServices = vendorServices.stream().filter(s -> s.getDeletedAt() == null).count();
        Long activeServices = vendorServices.stream()
                .filter(service -> service.getIsAvailable()
                        && service.getApprovalStatus() == com.bookkaro.model.Service.ApprovalStatus.APPROVED)
                .count();
        
        // Average rating for vendor's services
        List<Review> vendorReviews = reviewRepository.findByServiceIdIn(serviceIds).stream()
                .filter(review -> !review.getCreatedAt().isBefore(since))
                .collect(Collectors.toList());
        Double averageServiceRating = vendorReviews.isEmpty() ? 0.0 
            : vendorReviews.stream().mapToInt(Review::getRating).average().orElse(0.0);
        
        return AnalyticsDto.builder()
                .totalBookings(totalBookings)
                .completedBookings(completedBookings)
                .cancelledBookings(cancelledBookings)
                .pendingBookings(pendingBookings)
                .totalRevenue(totalRevenue)
                .averageOrderValue(averageOrderValue)
                .completionRate(Math.round(completionRate * 10.0) / 10.0)
                .cancellationRate(Math.round(cancellationRate * 10.0) / 10.0)
                .totalServices(totalServices)
                .activeServices(activeServices)
                .averageServiceRating(Math.round(averageServiceRating * 10.0) / 10.0)
                .totalReviews((long) vendorReviews.size())
                .revenueOverTime(revenueOverTime(daily, days))
                .bookingsOverTime(bookingsOverTime(daily, days))
                .topServices(topServices(vendorServices, totals, 5))
                .categoryStats(categoryStats(vendorServices, totals))
                .recentActivities(getVendorRecentActivities(serviceIds, 10))
                .build();
    }

    private BigDecimal calculateTotalRevenue() {
        BigDecimal total = bookingRepository.sumTotalAmountByStatus(Booking.BookingStatus.COMPLETED);
        BigDecimal refunded = refundRepository.findRefundsOnCompletedBookings().stream()
                .map(row -> (BigDecimal) row[1])
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return (total != null ? total : BigDecimal.ZERO).subtract(refunded);
    }

    private record ServiceTotals(long bookings, BigDecimal revenue) {
        static final ServiceTotals NONE = new ServiceTotals(0, BigDecimal.ZERO);

        ServiceTotals plus(ServiceTotals other) {
            return new ServiceTotals(bookings + other.bookings, revenue.add(other.revenue));
        }
    }

    private record DayStats(long completed, long cancelled, long pending, BigDecimal revenue) {
        static final DayStats EMPTY = new DayStats(0, 0, 0, BigDecimal.ZERO);

        DayStats plus(DayStats other) {
            return new DayStats(completed + other.completed, cancelled + other.cancelled,
                    pending + other.pending, revenue.add(other.revenue));
        }
    }

    /** Completed booking count and revenue for every service, in one query */
    private Map<Long, ServiceTotals> completedTotalsByService() {
        Map<Long, ServiceTotals> totals = new HashMap<>();
        for (Object[] row : bookingRepository.sumByService(Booking.BookingStatus.COMPLETED)) {
            totals.put((Long) row[0], new ServiceTotals((Long) row[1],
                    row[2] != null ? (BigDecimal) row[2] : BigDecimal.ZERO));
        }
        return totals;
    }

    /** Bookings of the last N days grouped by creation date, in one query. Null serviceIds means all. */
    private Map<LocalDate, DayStats> dailyStats(List<Long> serviceIds, int days) {
        LocalDateTime start = LocalDate.now().minusDays(days - 1L).atStartOfDay();
        LocalDateTime end = LocalDate.now().plusDays(1).atStartOfDay();
        List<Object[]> rows = serviceIds == null
                ? bookingRepository.findCreatedStatusAndPrice(start, end)
                : bookingRepository.findCreatedStatusAndPriceForServices(serviceIds, start, end);

        Map<LocalDate, DayStats> result = new HashMap<>();
        for (Object[] row : rows) {
            Booking.BookingStatus status = (Booking.BookingStatus) row[1];
            boolean completed = status == Booking.BookingStatus.COMPLETED;
            DayStats one = new DayStats(
                    completed ? 1 : 0,
                    status == Booking.BookingStatus.CANCELLED ? 1 : 0,
                    status == Booking.BookingStatus.PENDING ? 1 : 0,
                    completed && row[2] != null ? (BigDecimal) row[2] : BigDecimal.ZERO);
            result.merge(((LocalDateTime) row[0]).toLocalDate(), one, DayStats::plus);
        }
        if (serviceIds == null) {
            for (Object[] row : refundRepository.findRefundsOnCompletedBookings()) {
                LocalDate date = ((LocalDateTime) row[0]).toLocalDate();
                if (result.containsKey(date)) {
                    result.merge(date, new DayStats(0, 0, 0, ((BigDecimal) row[1]).negate()), DayStats::plus);
                }
            }
        }
        return result;
    }

    private List<AnalyticsDto.RevenueDataPoint> revenueOverTime(Map<LocalDate, DayStats> daily, int days) {
        List<AnalyticsDto.RevenueDataPoint> dataPoints = new ArrayList<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM dd");
        for (int i = days - 1; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusDays(i);
            DayStats day = daily.getOrDefault(date, DayStats.EMPTY);
            dataPoints.add(AnalyticsDto.RevenueDataPoint.builder()
                    .date(date.format(formatter))
                    .revenue(day.revenue())
                    .bookingCount(day.completed())
                    .build());
        }
        return dataPoints;
    }

    private List<AnalyticsDto.BookingDataPoint> bookingsOverTime(Map<LocalDate, DayStats> daily, int days) {
        List<AnalyticsDto.BookingDataPoint> dataPoints = new ArrayList<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM dd");
        for (int i = days - 1; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusDays(i);
            DayStats day = daily.getOrDefault(date, DayStats.EMPTY);
            dataPoints.add(AnalyticsDto.BookingDataPoint.builder()
                    .date(date.format(formatter))
                    .completed(day.completed())
                    .cancelled(day.cancelled())
                    .pending(day.pending())
                    .build());
        }
        return dataPoints;
    }

    private List<AnalyticsDto.TopService> topServices(List<com.bookkaro.model.Service> services,
                                                      Map<Long, ServiceTotals> totals, int limit) {
        return services.stream()
                .filter(service -> totals.containsKey(service.getId()))
                .map(service -> {
                    ServiceTotals total = totals.get(service.getId());
                    BigDecimal avgRating = service.getAverageRating();
                    return AnalyticsDto.TopService.builder()
                            .serviceId(service.getId())
                            .serviceName(service.getServiceName())
                            .bookingCount(total.bookings())
                            .revenue(total.revenue())
                            .averageRating(avgRating != null ? avgRating.doubleValue() : 0.0)
                            .build();
                })
                .sorted(Comparator.comparing(AnalyticsDto.TopService::getRevenue).reversed())
                .limit(limit)
                .collect(Collectors.toList());
    }

    private List<AnalyticsDto.TopVendor> topVendors(List<com.bookkaro.model.Service> services,
                                                    Map<Long, ServiceTotals> totals, int limit) {
        Map<Long, ServiceTotals> byVendor = new HashMap<>();
        Map<Long, Vendor> vendors = new HashMap<>();
        for (com.bookkaro.model.Service service : services) {
            ServiceTotals total = totals.get(service.getId());
            if (total != null && service.getVendor() != null) {
                vendors.put(service.getVendor().getId(), service.getVendor());
                byVendor.merge(service.getVendor().getId(), total, ServiceTotals::plus);
            }
        }

        return byVendor.entrySet().stream()
                .map(entry -> {
                    Vendor vendor = vendors.get(entry.getKey());
                    BigDecimal avgRating = vendor.getAverageRating();
                    return AnalyticsDto.TopVendor.builder()
                            .vendorId(vendor.getId())
                            .businessName(vendor.getBusinessName())
                            .city(vendor.getCity())
                            .state(vendor.getState())
                            .bookingCount(entry.getValue().bookings())
                            .revenue(entry.getValue().revenue())
                            .averageRating(avgRating != null ? avgRating.doubleValue() : 0.0)
                            .build();
                })
                .sorted(Comparator.comparing(AnalyticsDto.TopVendor::getRevenue).reversed())
                .limit(limit)
                .collect(Collectors.toList());
    }

    private List<AnalyticsDto.CategoryStats> categoryStats(List<com.bookkaro.model.Service> allServices,
                                                           Map<Long, ServiceTotals> totals) {
        Map<String, List<com.bookkaro.model.Service>> servicesByCategory = allServices.stream()
                .collect(Collectors.groupingBy(s -> s.getCategory() != null ? s.getCategory().getName() : "Uncategorized"));

        return servicesByCategory.entrySet().stream()
                .map(entry -> {
                    List<com.bookkaro.model.Service> services = entry.getValue();
                    ServiceTotals total = services.stream()
                            .map(s -> totals.getOrDefault(s.getId(), ServiceTotals.NONE))
                            .reduce(ServiceTotals.NONE, ServiceTotals::plus);
                    double avgRating = services.stream()
                            .map(com.bookkaro.model.Service::getAverageRating)
                            .filter(rating -> rating != null && rating.compareTo(BigDecimal.ZERO) > 0)
                            .mapToDouble(BigDecimal::doubleValue)
                            .average()
                            .orElse(0.0);

                    return AnalyticsDto.CategoryStats.builder()
                            .category(entry.getKey())
                            .serviceCount((long) services.size())
                            .bookingCount(total.bookings())
                            .revenue(total.revenue())
                            .averageRating(Math.round(avgRating * 10.0) / 10.0)
                            .build();
                })
                .sorted(Comparator.comparing(AnalyticsDto.CategoryStats::getRevenue).reversed())
                .collect(Collectors.toList());
    }

    private List<AnalyticsDto.RecentActivity> getRecentActivities(int limit) {
        List<AnalyticsDto.RecentActivity> activities = new ArrayList<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM dd, HH:mm");
        
        // Recent bookings
        List<Booking> recentBookings = bookingRepository.findTop10ByOrderByCreatedAtDesc();
        for (Booking booking : recentBookings) {
            activities.add(AnalyticsDto.RecentActivity.builder()
                    .type("BOOKING")
                    .description("New booking for " + booking.getService().getServiceName())
                    .timestamp(booking.getCreatedAt().format(formatter))
                    .status(booking.getStatus().toString())
                    .build());
        }
        
        return activities.stream()
                .limit(limit)
                .collect(Collectors.toList());
    }

    private List<AnalyticsDto.RecentActivity> getVendorRecentActivities(List<Long> serviceIds, int limit) {
        List<AnalyticsDto.RecentActivity> activities = new ArrayList<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM dd, HH:mm");
        
        // Recent bookings for vendor's services
        List<Booking> recentBookings = bookingRepository.findTop10ByServiceIdInOrderByCreatedAtDesc(serviceIds);
        for (Booking booking : recentBookings) {
            activities.add(AnalyticsDto.RecentActivity.builder()
                    .type("BOOKING")
                    .description("Booking for " + booking.getService().getServiceName())
                    .timestamp(booking.getCreatedAt().format(formatter))
                    .status(booking.getStatus().toString())
                    .build());
        }
        
        return activities.stream()
                .limit(limit)
                .collect(Collectors.toList());
    }

    private AnalyticsDto getEmptyAnalytics() {
        return AnalyticsDto.builder()
                .totalBookings(0L)
                .completedBookings(0L)
                .cancelledBookings(0L)
                .pendingBookings(0L)
                .totalRevenue(BigDecimal.ZERO)
                .averageOrderValue(BigDecimal.ZERO)
                .completionRate(0.0)
                .cancellationRate(0.0)
                .totalServices(0L)
                .activeServices(0L)
                .averageServiceRating(0.0)
                .totalReviews(0L)
                .revenueOverTime(Collections.emptyList())
                .bookingsOverTime(Collections.emptyList())
                .topServices(Collections.emptyList())
                .categoryStats(Collections.emptyList())
                .recentActivities(Collections.emptyList())
                .build();
    }
}
