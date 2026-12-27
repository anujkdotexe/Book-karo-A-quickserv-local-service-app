package com.bookkaro.service;

import com.bookkaro.dto.BookingDto;
import com.bookkaro.dto.CreateServiceRequest;
import com.bookkaro.dto.ServiceDto;
import com.bookkaro.dto.UpdateServiceRequest;
import com.bookkaro.dto.VendorAvailabilityDto;
import com.bookkaro.dto.VendorDashboardStats;
import com.bookkaro.exception.BadRequestException;
import com.bookkaro.exception.ConflictException;
import com.bookkaro.exception.ResourceNotFoundException;
import com.bookkaro.exception.UnauthorizedException;
import com.bookkaro.model.Booking;
import com.bookkaro.model.Category;
import com.bookkaro.model.Review;
import com.bookkaro.model.Vendor;
import com.bookkaro.model.VendorAvailability;
import com.bookkaro.repository.BookingRepository;
import com.bookkaro.repository.CartItemRepository;
import com.bookkaro.repository.CategoryRepository;
import com.bookkaro.repository.ReviewRepository;
import com.bookkaro.repository.ServiceRepository;
import com.bookkaro.repository.VendorAvailabilityRepository;
import com.bookkaro.repository.VendorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VendorService {

    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");

    private final VendorRepository vendorRepository;
    private final BookingRepository bookingRepository;
    private final CartItemRepository cartItemRepository;
    private final ServiceRepository serviceRepository;
    private final CategoryRepository categoryRepository;
    private final VendorAvailabilityRepository availabilityRepository;
    private final ReviewRepository reviewRepository;
    private final AuditLogService auditLogService;
    private final BookingService bookingService;

    /**
     * Get vendor dashboard statistics
     */
    public VendorDashboardStats getDashboardStats(Long userId) {
        Vendor vendor = getVendorByUserId(userId);

        List<com.bookkaro.model.Service> vendorServices = serviceRepository.findByVendorId(vendor.getId());
        // Newest first
        List<Booking> allBookings = bookingRepository.findByVendorIdWithDetails(vendor.getId());
        Map<String, Long> counts = BookingService.toCounts(bookingRepository.countByStatusForVendor(vendor.getId()));

        long activeServices = vendorServices.stream()
                .filter(s -> s.getIsAvailable() && s.getApprovalStatus() == com.bookkaro.model.Service.ApprovalStatus.APPROVED)
                .count();

        List<Booking> completed = allBookings.stream()
            .filter(b -> b.getStatus() == Booking.BookingStatus.COMPLETED)
            .toList();

        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        BigDecimal totalRevenue = earnings(completed);
        BigDecimal monthlyRevenue = earnings(completed.stream()
            .filter(b -> b.getCreatedAt().isAfter(monthStart))
            .toList());

        double averageRating = vendor.getAverageRating() != null ?
            vendor.getAverageRating().doubleValue() : 0.0;

        List<VendorDashboardStats.RecentBooking> recentBookings = allBookings.stream()
            .limit(5)
            .map(booking -> VendorDashboardStats.RecentBooking.builder()
                .id(booking.getId())
                .customerName(booking.getUser().getFullName())
                .serviceName(booking.getService().getServiceName())
                .status(booking.getStatus().toString())
                .bookingDate(booking.getScheduledAt() != null
                    ? booking.getScheduledAt().toLocalDate().toString()
                    : booking.getCreatedAt().toLocalDate().toString())
                .price(BookingService.vendorAmount(booking))
                .vendorAmount(BookingService.vendorAmount(booking))
                .build())
            .collect(Collectors.toList());

        Map<Long, List<Booking>> byService = allBookings.stream()
            .collect(Collectors.groupingBy(b -> b.getService().getId()));

        List<VendorDashboardStats.ServicePerformance> topServices = vendorServices.stream()
            .map(service -> {
                List<Booking> own = byService.getOrDefault(service.getId(), List.of());
                return VendorDashboardStats.ServicePerformance.builder()
                    .serviceId(service.getId())
                    .serviceName(service.getServiceName())
                    .bookingCount((long) own.size())
                    .revenue(earnings(own.stream()
                        .filter(b -> b.getStatus() == Booking.BookingStatus.COMPLETED)
                        .toList()))
                    .averageRating(service.getAverageRating() != null ?
                        service.getAverageRating().doubleValue() : 0.0)
                    .build();
            })
            .sorted((a, b) -> Long.compare(b.getBookingCount(), a.getBookingCount()))
            .limit(5)
            .collect(Collectors.toList());

        // Weekly revenue data (last 7 days)
        List<VendorDashboardStats.RevenueData> weeklyRevenue = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusDays(i);
            List<Booking> day = allBookings.stream()
                .filter(b -> b.getCreatedAt().toLocalDate().equals(date))
                .toList();

            weeklyRevenue.add(VendorDashboardStats.RevenueData.builder()
                .date(date.toString())
                .amount(earnings(day.stream()
                    .filter(b -> b.getStatus() == Booking.BookingStatus.COMPLETED)
                    .toList()))
                .bookings((long) day.size())
                .build());
        }

        return VendorDashboardStats.builder()
            .totalBookings(counts.get("ALL"))
            .pendingBookings(counts.get("PENDING"))
            .confirmedBookings(counts.get("CONFIRMED"))
            .completedBookings(counts.get("COMPLETED"))
            .totalServices((long) vendorServices.size())
            .activeServices(activeServices)
            .totalRevenue(totalRevenue)
            .monthlyRevenue(monthlyRevenue)
            .averageRating(averageRating)
            .totalReviews(vendor.getTotalReviews() != null ? vendor.getTotalReviews().longValue() : 0L)
            .availabilitySlots(availabilityRepository.findByVendorId(vendor.getId()).size())
            .avgResponseTime(calculateAvgResponseTime(allBookings))
            .recentBookings(recentBookings)
            .topServices(topServices)
            .weeklyRevenue(weeklyRevenue)
            .build();
    }

    private static BigDecimal earnings(List<Booking> bookings) {
        return bookings.stream()
            .map(BookingService::vendorAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /**
     * Calculate average response time from PENDING to CONFIRMED
     * Note: Using updatedAt as approximation since we don't track status change timestamps
     */
    private String calculateAvgResponseTime(List<Booking> bookings) {
        List<Booking> confirmedBookings = bookings.stream()
            .filter(b -> b.getStatus() == Booking.BookingStatus.CONFIRMED ||
                         b.getStatus() == Booking.BookingStatus.COMPLETED)
            .collect(Collectors.toList());

        if (confirmedBookings.isEmpty()) {
            return "N/A";
        }

        long totalMinutes = confirmedBookings.stream()
            .filter(b -> b.getUpdatedAt() != null)
            .mapToLong(b -> java.time.Duration.between(b.getCreatedAt(), b.getUpdatedAt()).toMinutes())
            .sum();

        long avgMinutes = totalMinutes / Math.max(confirmedBookings.size(), 1);

        if (avgMinutes < 60) {
            return avgMinutes + "m";
        } else if (avgMinutes < 1440) {
            return String.format("%.1fh", avgMinutes / 60.0);
        }
        return String.format("%.1fd", avgMinutes / 1440.0);
    }

    /**
     * Get vendor by user ID
     */
    public Vendor getVendorByUserId(Long userId) {
        return vendorRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Vendor profile not found for user"));
    }

    // Writes need a vendor who is not suspended, rejected or deactivated
    private Vendor requireActiveVendor(Long userId) {
        Vendor vendor = getVendorByUserId(userId);
        BookingService.requireActiveVendor(vendor);
        return vendor;
    }

    /**
     * Get vendor bookings with pagination
     */
    public Map<String, Object> getVendorBookingsPaginated(Long userId, String statusStr, int page, int size) {
        Vendor vendor = getVendorByUserId(userId);

        EnumSet<Booking.BookingStatus> statuses = EnumSet.allOf(Booking.BookingStatus.class);
        if (statusStr != null && !statusStr.isEmpty() && !statusStr.equals("ALL")) {
            try {
                statuses = EnumSet.of(Booking.BookingStatus.valueOf(statusStr.toUpperCase()));
            } catch (IllegalArgumentException e) {
                // Unknown status: return all bookings
            }
        }

        Page<Booking> bookings = bookingRepository.findPageByVendorId(vendor.getId(), statuses,
            PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 1000)));

        Map<String, Object> response = new HashMap<>();
        response.put("content", bookingService.toVendorDtos(bookings.getContent()));
        response.put("currentPage", bookings.getNumber());
        response.put("totalPages", bookings.getTotalPages());
        response.put("totalElements", bookings.getTotalElements());
        response.put("size", bookings.getSize());
        return response;
    }

    public Map<String, Long> getBookingStatusCounts(Long userId) {
        return BookingService.toCounts(
            bookingRepository.countByStatusForVendor(getVendorByUserId(userId).getId()));
    }

    /**
     * Update booking status (accept/reject/complete)
     */
    @Transactional
    public BookingDto updateBookingStatus(Long userId, Long bookingId, String newStatus) {
        Vendor vendor = getVendorByUserId(userId);
        Booking booking = bookingService.requireBooking(bookingId);

        if (!booking.getService().getVendor().getId().equals(vendor.getId())) {
            throw new UnauthorizedException("Unauthorized: Booking does not belong to your services");
        }

        Booking.BookingStatus status;
        try {
            status = Booking.BookingStatus.valueOf(newStatus);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid booking status: " + newStatus);
        }

        return bookingService.toVendorDto(bookingService.changeStatus(
            booking, status, userId, BookingService.Actor.VENDOR, null));
    }

    /**
     * Get vendor services
     */
    public List<ServiceDto> getVendorServices(Long userId) {
        Vendor vendor = getVendorByUserId(userId);
        return serviceRepository.findByVendorId(vendor.getId()).stream()
                .map(ServiceDto::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Create new service
     * Validates service city matches vendor city
     */
    @Transactional
    public ServiceDto createService(Long userId, CreateServiceRequest request) {
        Vendor vendor = requireActiveVendor(userId);

        if (request.getPrice() == null || request.getPrice().signum() <= 0) {
            throw new BadRequestException("Price must be greater than 0");
        }

        Category category = requireCategory(request.getCategoryId());
        requireVendorCity(vendor, request.getCity());

        com.bookkaro.model.Service service = com.bookkaro.model.Service.builder()
            .vendor(vendor)
            .category(category)
            .categoryLegacy(category.getName()) // search still reads this column
            .serviceName(request.getServiceName())
            .description(request.getDescription())
            .price(request.getPrice())
            .city(request.getCity() != null ? request.getCity() : vendor.getCity())
            .address(request.getLocation()) // location maps to address field
            .durationMinutes(request.getEstimatedDuration())
            .isAvailable(false) // New services are not available until approved
            .approvalStatus(com.bookkaro.model.Service.ApprovalStatus.PENDING)
            .build();

        service = serviceRepository.save(service);

        Map<String, Object> auditData = new HashMap<>();
        auditData.put("serviceName", service.getServiceName());
        auditData.put("categoryId", category.getId());
        auditData.put("categoryName", category.getName());
        auditData.put("price", service.getPrice());
        auditData.put("city", service.getCity());
        auditData.put("status", "PENDING_APPROVAL");
        auditLogService.log("SERVICE", service.getId(), "CREATE", userId, auditData);

        return ServiceDto.fromEntity(service);
    }

    /**
     * Update service
     * Validates service city matches vendor city (also applies to updates)
     */
    @Transactional
    public ServiceDto updateService(Long userId, Long serviceId, UpdateServiceRequest request) {
        Vendor vendor = requireActiveVendor(userId);
        com.bookkaro.model.Service service = requireOwnService(vendor, serviceId);
        requireVendorCity(vendor, request.getCity());

        if (request.getCategoryId() != null) {
            Category category = requireCategory(request.getCategoryId());
            service.setCategory(category);
            service.setCategoryLegacy(category.getName());
        }
        if (request.getServiceName() != null) {
            service.setServiceName(request.getServiceName());
        }
        if (request.getDescription() != null) {
            service.setDescription(request.getDescription());
        }
        if (request.getPrice() != null) {
            service.setPrice(request.getPrice());
        }
        if (request.getCity() != null) {
            service.setCity(request.getCity());
        }
        if (request.getLocation() != null) {
            service.setAddress(request.getLocation()); // location maps to address field
        }
        if (request.getEstimatedDuration() != null) {
            service.setDurationMinutes(request.getEstimatedDuration());
        }
        // The edit form always sends this flag, so only an actual change needs approval
        if (request.getIsAvailable() != null && !request.getIsAvailable().equals(service.getIsAvailable())) {
            setAvailability(service, request.getIsAvailable());
        }

        service = serviceRepository.save(service);

        Map<String, Object> auditData = new HashMap<>();
        auditData.put("serviceId", serviceId);
        auditData.put("serviceName", service.getServiceName());
        if (request.getServiceName() != null) auditData.put("updatedName", request.getServiceName());
        if (request.getPrice() != null) auditData.put("updatedPrice", request.getPrice());
        if (request.getIsAvailable() != null) auditData.put("updatedAvailability", request.getIsAvailable());
        auditLogService.log("SERVICE", serviceId, "UPDATE", userId, auditData);

        return ServiceDto.fromEntity(service);
    }

    /**
     * Soft delete: past bookings and reviews keep pointing at the service
     */
    @Transactional
    public void deleteService(Long userId, Long serviceId) {
        Vendor vendor = requireActiveVendor(userId);
        com.bookkaro.model.Service service = requireOwnService(vendor, serviceId);

        long active = bookingRepository.findByServiceIdIn(List.of(serviceId)).stream()
            .filter(b -> b.getStatus() == Booking.BookingStatus.CONFIRMED ||
                        b.getStatus() == Booking.BookingStatus.PENDING ||
                        b.getStatus() == Booking.BookingStatus.IN_PROGRESS)
            .count();
        if (active > 0) {
            throw new ConflictException("Cannot delete service with " + active + " active booking(s). Cancel bookings first.");
        }

        int removedFromCarts = cartItemRepository.deleteByServiceId(serviceId);
        service.setIsAvailable(false);
        service.setDeletedAt(LocalDateTime.now());
        serviceRepository.save(service);

        Map<String, Object> auditData = new HashMap<>();
        auditData.put("serviceName", service.getServiceName());
        auditData.put("price", service.getPrice());
        auditData.put("city", service.getCity());
        auditData.put("removedFromCarts", removedFromCarts);
        auditLogService.log("SERVICE", serviceId, "DELETE", userId, auditData);
    }

    /**
     * Toggle service availability
     */
    @Transactional
    public ServiceDto toggleServiceAvailability(Long userId, Long serviceId) {
        Vendor vendor = requireActiveVendor(userId);
        com.bookkaro.model.Service service = requireOwnService(vendor, serviceId);
        setAvailability(service, !service.getIsAvailable());
        return ServiceDto.fromEntity(serviceRepository.save(service));
    }

    private void setAvailability(com.bookkaro.model.Service service, boolean available) {
        if (available && service.getApprovalStatus() != com.bookkaro.model.Service.ApprovalStatus.APPROVED) {
            throw new BadRequestException("Cannot change availability: Service must be approved by admin first");
        }
        service.setIsAvailable(available);
    }

    private com.bookkaro.model.Service requireOwnService(Vendor vendor, Long serviceId) {
        com.bookkaro.model.Service service = serviceRepository.findById(serviceId)
            .filter(s -> s.getDeletedAt() == null)
            .orElseThrow(() -> new ResourceNotFoundException("Service not found"));
        if (service.getVendor() == null || !service.getVendor().getId().equals(vendor.getId())) {
            throw new UnauthorizedException("Unauthorized: Service does not belong to you");
        }
        return service;
    }

    private Category requireCategory(Long categoryId) {
        return categoryRepository.findById(categoryId)
            .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
    }

    private void requireVendorCity(Vendor vendor, String city) {
        if (city != null && vendor.getCity() != null && !city.equalsIgnoreCase(vendor.getCity())) {
            throw new BadRequestException(String.format(
                "Service city '%s' must match vendor city '%s'. Vendors can only create services in their own city.",
                city, vendor.getCity()
            ));
        }
    }

    // ---------------------------------------------------------------- reviews

    /**
     * Get all reviews for vendor's services
     * Supports Total Reviews page for vendors
     */
    public List<Map<String, Object>> getVendorReviews(Long userId) {
        Vendor vendor = getVendorByUserId(userId);
        return reviewRepository.findByVendorIdWithDetails(vendor.getId()).stream()
            .map(this::reviewToMap)
            .collect(Collectors.toList());
    }

    @Transactional
    public Map<String, Object> replyToReview(Long userId, Long reviewId, String response) {
        Vendor vendor = requireActiveVendor(userId);
        if (response == null || response.isBlank() || response.length() > 1000) {
            throw new BadRequestException("Response must be 1 to 1000 characters");
        }
        Review review = reviewRepository.findById(reviewId)
            .orElseThrow(() -> new ResourceNotFoundException("Review not found"));
        if (!review.getVendor().getId().equals(vendor.getId())) {
            throw new UnauthorizedException("This review is not about your service");
        }
        review.setVendorResponse(response.trim());
        review.setResponseAt(LocalDateTime.now());
        return reviewToMap(reviewRepository.save(review));
    }

    /** Recalculate a vendor's rating from its reviews. Call after a review is added, changed or removed. */
    @Transactional
    public void refreshRating(Long vendorId) {
        Vendor vendor = vendorRepository.findById(vendorId)
            .orElseThrow(() -> new ResourceNotFoundException("Vendor not found"));
        Object[] row = reviewRepository.ratingSummaryByVendorId(vendorId).get(0);
        double average = row[0] != null ? ((Number) row[0]).doubleValue() : 0.0;
        vendor.setAverageRating(BigDecimal.valueOf(average).setScale(2, RoundingMode.HALF_UP));
        vendor.setTotalReviews(((Number) row[1]).intValue());
        vendorRepository.save(vendor);
    }

    private Map<String, Object> reviewToMap(Review review) {
        Map<String, Object> dto = new HashMap<>();
        dto.put("id", review.getId());
        dto.put("rating", review.getRating());
        dto.put("comment", review.getComment());
        dto.put("createdAt", review.getCreatedAt());
        dto.put("userName", review.getUser().getFirstName() + " " + review.getUser().getLastName());
        dto.put("serviceName", review.getService().getServiceName());
        dto.put("serviceId", review.getService().getId());
        dto.put("vendorResponse", review.getVendorResponse());
        dto.put("responseAt", review.getResponseAt());
        return dto;
    }

    // ---------------------------------------------------------------- availability

    /** The vendor's weekly slots */
    public List<VendorAvailabilityDto> getVendorAvailabilities(Long userId) {
        Vendor vendor = getVendorByUserId(userId);
        return availabilityRepository.findByVendorIdAndIsRecurringTrue(vendor.getId()).stream()
                .filter(a -> a.getDayOfWeek() != null && a.getStartTime() != null && a.getEndTime() != null)
                .map(this::availabilityToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public VendorAvailabilityDto createAvailability(Long userId, VendorAvailabilityDto request) {
        Vendor vendor = requireActiveVendor(userId);
        VendorAvailability availability = VendorAvailability.builder()
                .vendor(vendor)
                .createdBy(userId)
                .build();
        return saveAvailability(userId, availability, request);
    }

    @Transactional
    public VendorAvailabilityDto updateAvailability(Long userId, Long id, VendorAvailabilityDto request) {
        Vendor vendor = requireActiveVendor(userId);
        return saveAvailability(userId, requireOwnAvailability(vendor, id), request);
    }

    @Transactional
    public void deleteAvailability(Long userId, Long id) {
        Vendor vendor = requireActiveVendor(userId);
        availabilityRepository.delete(requireOwnAvailability(vendor, id));
    }

    private VendorAvailability requireOwnAvailability(Vendor vendor, Long id) {
        VendorAvailability availability = availabilityRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Availability slot not found"));
        if (!availability.getVendor().getId().equals(vendor.getId())) {
            throw new UnauthorizedException("Unauthorized: Availability does not belong to you");
        }
        return availability;
    }

    private VendorAvailabilityDto saveAvailability(Long userId, VendorAvailability availability,
                                                   VendorAvailabilityDto request) {
        short day = (short) (DayOfWeek.valueOf(request.getDayOfWeek()).getValue() % 7); // 0=Sunday
        LocalTime start = LocalTime.parse(request.getStartTime());
        LocalTime end = LocalTime.parse(request.getEndTime());
        if (java.time.Duration.between(start, end).toMinutes() < 30) {
            throw new BadRequestException("End time must be at least 30 minutes after start time");
        }
        boolean available = request.getIsAvailable() == null || request.getIsAvailable();

        boolean overlaps = available && availabilityRepository
                .findRecurringAvailabilitiesByDay(availability.getVendor().getId(), day).stream()
                .filter(a -> !a.getId().equals(availability.getId()) && Boolean.TRUE.equals(a.getIsAvailable()))
                .filter(a -> a.getStartTime() != null && a.getEndTime() != null)
                .anyMatch(a -> start.isBefore(a.getEndTime()) && end.isAfter(a.getStartTime()));
        if (overlaps) {
            throw new ConflictException("This slot overlaps another slot on the same day");
        }

        availability.setDayOfWeek(day);
        availability.setStartTime(start);
        availability.setEndTime(end);
        availability.setIsAvailable(available);
        availability.setIsRecurring(true);
        availability.setSpecialNote(request.getSpecialNote());
        availability.setUpdatedBy(userId);
        return availabilityToDto(availabilityRepository.save(availability));
    }

    private VendorAvailabilityDto availabilityToDto(VendorAvailability a) {
        return VendorAvailabilityDto.builder()
                .id(a.getId())
                .dayOfWeek(DayOfWeek.of(a.getDayOfWeek() == 0 ? 7 : a.getDayOfWeek()).name())
                .startTime(a.getStartTime().format(TIME_FORMAT))
                .endTime(a.getEndTime().format(TIME_FORMAT))
                .isAvailable(a.getIsAvailable())
                .specialNote(a.getSpecialNote())
                .build();
    }
}
