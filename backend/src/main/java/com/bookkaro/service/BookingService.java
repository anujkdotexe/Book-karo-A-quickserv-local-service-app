package com.bookkaro.service;

import com.bookkaro.constants.BookingConstants;
import com.bookkaro.dto.AvailableSlot;
import com.bookkaro.dto.BookingDto;
import com.bookkaro.exception.AvailabilityException;
import com.bookkaro.exception.BadRequestException;
import com.bookkaro.exception.BookingException;
import com.bookkaro.exception.ResourceNotFoundException;
import com.bookkaro.exception.UnauthorizedException;
import com.bookkaro.model.*;
import com.bookkaro.model.Booking.BookingStatus;
import com.bookkaro.model.Booking.PaymentStatus;
import com.bookkaro.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * Booking rules: creation, rescheduling, status changes and availability.
 * Every status change goes through {@link #changeStatus} or {@link #cancel}.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class BookingService {

    /** Who is asking for a status change */
    public enum Actor { CUSTOMER, VENDOR, ADMIN }

    private static final Map<BookingStatus, Set<BookingStatus>> TRANSITIONS = Map.of(
            BookingStatus.PENDING, EnumSet.of(BookingStatus.CONFIRMED, BookingStatus.CANCELLED),
            BookingStatus.CONFIRMED, EnumSet.of(BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED,
                    BookingStatus.CANCELLED, BookingStatus.NO_SHOW),
            BookingStatus.IN_PROGRESS, EnumSet.of(BookingStatus.COMPLETED, BookingStatus.CANCELLED),
            BookingStatus.COMPLETED, EnumSet.noneOf(BookingStatus.class),
            BookingStatus.CANCELLED, EnumSet.noneOf(BookingStatus.class),
            BookingStatus.NO_SHOW, EnumSet.noneOf(BookingStatus.class));

    private static final DateTimeFormatter DISPLAY_FORMAT = DateTimeFormatter.ofPattern("MMM dd, yyyy 'at' HH:mm");
    private static final long NONE = -1L;

    private final BookingRepository bookingRepository;
    private final ServiceRepository serviceRepository;
    private final UserRepository userRepository;
    private final VendorRepository vendorRepository;
    private final AddressRepository addressRepository;
    private final VendorAvailabilityRepository vendorAvailabilityRepository;
    private final PaymentRepository paymentRepository;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;
    private final CouponService couponService;
    private final PricingService pricingService;
    private final ReviewRepository reviewRepository;

    // ---------------------------------------------------------------- creation

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public Booking createBooking(Long serviceId, Long addressId, LocalDate date, LocalTime time,
                                 String couponCode, String userEmail, String notes) {
        User user = requireUser(userEmail);
        Address address = requireAddress(addressId, user);
        com.bookkaro.model.Service service = requireService(serviceId);
        LocalDateTime scheduledAt = validateSlot(user, service, address, date, time, NONE);

        Coupon coupon = null;
        BigDecimal discount = BigDecimal.ZERO;
        if (couponCode != null && !couponCode.trim().isEmpty()) {
            CouponService.CouponValidationResult result =
                    couponService.validateCoupon(couponCode, service.getPrice(), user.getId());
            if (!result.isValid()) {
                throw new BookingException("Coupon validation failed: " + result.getMessage());
            }
            coupon = result.getCoupon();
            discount = result.getDiscountAmount();
        }

        Booking booking = saveNewBooking(user, service, address, scheduledAt, notes,
                discount, pricingService.serviceFee(), null);
        if (coupon != null && discount.signum() > 0) {
            couponService.recordUsage(coupon, user, booking, service.getPrice(), discount);
        }
        return booking;
    }

    /**
     * Persist an already validated booking. Total = price - discount + service fee.
     * A null reference lets the entity generate one.
     */
    @Transactional
    public Booking saveNewBooking(User user, com.bookkaro.model.Service service, Address address,
                                  LocalDateTime scheduledAt, String notes,
                                  BigDecimal discount, BigDecimal serviceFee, String reference) {
        Booking booking = Booking.builder()
                .user(user)
                .vendor(service.getVendor())
                .service(service)
                .address(address)
                .scheduledAt(scheduledAt)
                .specialRequests(notes)
                .priceService(service.getPrice())
                .priceDiscount(discount)
                .priceTotal(service.getPrice().subtract(discount).add(serviceFee))
                .bookingReference(reference)
                .status(BookingStatus.PENDING)
                .paymentStatus(PaymentStatus.UNPAID)
                .build();
        booking = bookingRepository.save(booking);

        notifyCustomer(booking, "BOOKING", "Booking Received", String.format(
                "Your booking for %s on %s has been received and is awaiting confirmation",
                serviceName(booking), booking.getScheduledAt().format(DISPLAY_FORMAT)));

        Map<String, Object> audit = new HashMap<>();
        audit.put("serviceId", service.getId());
        audit.put("serviceName", service.getServiceName());
        audit.put("vendorId", booking.getVendor().getId());
        audit.put("scheduledAt", booking.getScheduledAt().toString());
        audit.put("amount", booking.getPriceTotal().toString());
        audit.put("status", BookingStatus.PENDING.toString());
        auditLogService.log("BOOKING", booking.getId(), "CREATE", user.getId(), audit);
        return booking;
    }

    /**
     * All checks a booking must pass to take a time slot. Used for create,
     * checkout, reschedule and repeat.
     */
    public LocalDateTime validateSlot(User user, com.bookkaro.model.Service service, Address address,
                                      LocalDate date, LocalTime time, long excludeBookingId) {
        requireBookable(service);
        requireSameCity(service, address);

        LocalDateTime now = AppTime.now();
        LocalDateTime scheduledAt = LocalDateTime.of(date, time);
        if (scheduledAt.isBefore(now)) {
            throw new BadRequestException(BookingConstants.BOOKING_PAST_TIME_ERROR);
        }
        if (scheduledAt.isBefore(now.plusHours(BookingConstants.MIN_ADVANCE_HOURS))) {
            throw new BadRequestException(BookingConstants.BOOKING_ADVANCE_TIME_ERROR);
        }
        if (scheduledAt.isAfter(now.plusDays(BookingConstants.MAX_ADVANCE_DAYS))) {
            throw new BadRequestException(BookingConstants.BOOKING_MAX_ADVANCE_ERROR);
        }

        LocalTime from = service.getAvailableFromTime();
        LocalTime to = service.getAvailableToTime();
        if (from != null && to != null && (time.isBefore(from) || time.isAfter(to))) {
            throw new BadRequestException(String.format(
                    "Booking time %s is outside service hours %s to %s", time, from, to));
        }

        boolean vendorOpen = windowsFor(service.getVendor().getId(), date).stream()
                .anyMatch(w -> !time.isBefore(w[0]) && !time.isAfter(w[1]));
        if (!vendorOpen) {
            throw new AvailabilityException(
                    "Vendor is not available at the requested date and time. Please choose a different time slot.");
        }

        if (bookingRepository.countCustomerClashes(user.getId(), service.getId(), scheduledAt, excludeBookingId) > 0) {
            throw new BookingException("You already have a booking for this service at this date and time");
        }
        if (bookingRepository.countVendorClashes(service.getVendor().getId(), scheduledAt, excludeBookingId) > 0) {
            throw new BookingException(
                    "This vendor is already booked at this date and time. Please choose a different time");
        }
        return scheduledAt;
    }

    public void requireBookable(com.bookkaro.model.Service service) {
        if (service.getDeletedAt() != null || !Boolean.TRUE.equals(service.getIsAvailable())) {
            throw new BadRequestException(BookingConstants.SERVICE_NOT_AVAILABLE_ERROR);
        }
        if (service.getApprovalStatus() != com.bookkaro.model.Service.ApprovalStatus.APPROVED) {
            throw new BadRequestException("Service is not approved for booking");
        }
        Vendor vendor = service.getVendor();
        if (vendor == null || !Boolean.TRUE.equals(vendor.getIsActive())
                || vendor.getApprovalStatus() != Vendor.ApprovalStatus.APPROVED) {
            throw new BadRequestException("This vendor is not currently accepting bookings");
        }
    }

    // The chosen service is never swapped for another one: price and vendor must be what the customer saw
    private void requireSameCity(com.bookkaro.model.Service service, Address address) {
        if (address == null || address.getCity() == null || service.getCity() == null) {
            return;
        }
        if (!address.getCity().trim().equalsIgnoreCase(service.getCity().trim())) {
            throw new BadRequestException(String.format(
                    "%s is offered in %s, but your address is in %s. Please choose a service in your city.",
                    service.getServiceName(), service.getCity(), address.getCity()));
        }
    }

    /** Open [start, end] windows of a vendor on a date */
    private List<LocalTime[]> windowsFor(Long vendorId, LocalDate date) {
        short dayOfWeek = (short) (date.getDayOfWeek().getValue() % 7); // 0=Sunday
        List<LocalTime[]> windows = new ArrayList<>();
        for (VendorAvailability a : vendorAvailabilityRepository.findRecurringAvailabilitiesByDay(vendorId, dayOfWeek)) {
            if (Boolean.TRUE.equals(a.getIsAvailable()) && a.getStartTime() != null && a.getEndTime() != null) {
                windows.add(new LocalTime[]{a.getStartTime(), a.getEndTime()});
            }
        }
        for (VendorAvailability a : vendorAvailabilityRepository.findOneOffAvailabilities(
                vendorId, date.atStartOfDay(), date.atTime(23, 59, 59))) {
            if (Boolean.TRUE.equals(a.getIsAvailable()) && a.getStartTs() != null && a.getEndTs() != null) {
                windows.add(new LocalTime[]{a.getStartTs().toLocalTime(), a.getEndTs().toLocalTime()});
            }
        }
        return windows;
    }

    /** Hourly slots built from the vendor's schedule and the service hours */
    @Transactional(readOnly = true)
    public List<AvailableSlot> availableSlots(Long serviceId, LocalDate date) {
        com.bookkaro.model.Service service = requireService(serviceId);
        Long vendorId = service.getVendor().getId();

        Set<LocalTime> booked = new HashSet<>();
        bookingRepository.findActiveByVendorBetween(vendorId, date.atStartOfDay(), date.plusDays(1).atStartOfDay())
                .forEach(b -> booked.add(b.getScheduledAt().toLocalTime()));

        LocalDateTime earliest = AppTime.now().plusHours(BookingConstants.MIN_ADVANCE_HOURS);
        SortedSet<LocalTime> starts = new TreeSet<>();
        for (LocalTime[] window : windowsFor(vendorId, date)) {
            int end = window[1].toSecondOfDay();
            for (int s = window[0].toSecondOfDay(); s < end; s += 3600) {
                starts.add(LocalTime.ofSecondOfDay(s));
            }
        }

        List<AvailableSlot> slots = new ArrayList<>();
        for (LocalTime start : starts) {
            if (service.getAvailableFromTime() != null && service.getAvailableToTime() != null
                    && (start.isBefore(service.getAvailableFromTime()) || start.isAfter(service.getAvailableToTime()))) {
                continue;
            }
            slots.add(AvailableSlot.builder()
                    .startTime(start)
                    .endTime(start.plusHours(1))
                    .available(!booked.contains(start) && !LocalDateTime.of(date, start).isBefore(earliest))
                    .build());
        }
        return slots;
    }

    // ---------------------------------------------------------------- changes

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public Booking reschedule(Long bookingId, String userEmail, LocalDate date, LocalTime time, String reason) {
        User user = requireUser(userEmail);
        Booking booking = requireOwnBooking(bookingId, user);
        if (booking.getStatus() != BookingStatus.PENDING && booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new BadRequestException("Only pending or confirmed bookings can be rescheduled");
        }
        LocalDateTime previous = booking.getScheduledAt();
        booking.setScheduledAt(validateSlot(user, booking.getService(), booking.getAddress(), date, time, bookingId));
        booking = bookingRepository.save(booking);

        Map<String, Object> audit = new HashMap<>();
        audit.put("previousScheduledAt", String.valueOf(previous));
        audit.put("scheduledAt", booking.getScheduledAt().toString());
        audit.put("reason", reason != null ? reason : "");
        auditLogService.log("BOOKING", bookingId, "RESCHEDULE", user.getId(), audit);
        return booking;
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public Booking repeat(Long bookingId, String userEmail, LocalDate date, LocalTime time, String notes) {
        User user = requireUser(userEmail);
        Booking original = requireOwnBooking(bookingId, user);
        Address address = original.getAddress();
        if (address != null && address.getDeletedAt() != null) {
            throw new BadRequestException("The address of the original booking was removed. Please book again with a new address.");
        }
        com.bookkaro.model.Service service = original.getService();
        LocalDateTime scheduledAt = validateSlot(user, service, address, date, time, NONE);
        return saveNewBooking(user, service, address, scheduledAt,
                notes != null ? notes : original.getNotes(),
                BigDecimal.ZERO, pricingService.serviceFee(), null);
    }

    /** Status change requested by the customer of the booking or the vendor providing it */
    @Transactional
    public Booking changeStatusAsUser(Long bookingId, String userEmail, BookingStatus newStatus) {
        User user = requireUser(userEmail);
        Booking booking = requireBooking(bookingId);
        Actor actor;
        // A customer cancelling their own booking acts as customer even if they are also its vendor
        if (booking.getUser().getId().equals(user.getId())
                && (newStatus == BookingStatus.CANCELLED || !isVendorOf(booking, user.getId()))) {
            actor = Actor.CUSTOMER;
        } else if (isVendorOf(booking, user.getId())) {
            actor = Actor.VENDOR;
        } else {
            throw new UnauthorizedException("Access denied");
        }
        return changeStatus(booking, newStatus, user.getId(), actor, null);
    }

    @Transactional
    public Booking cancelAsCustomer(Long bookingId, String userEmail, String reason) {
        User user = requireUser(userEmail);
        Booking booking = requireOwnBooking(bookingId, user);
        return cancel(booking, user.getId(), Actor.CUSTOMER, reason);
    }

    /**
     * The single cancel path. Releases the coupon, voids an uncollected cash payment,
     * notifies and audits. Money already paid is returned through a refund request.
     */
    @Transactional
    public Booking cancel(Booking booking, Long actorUserId, Actor actor, String reason) {
        return changeStatus(booking, BookingStatus.CANCELLED, actorUserId, actor, reason);
    }

    @Transactional
    public Booking changeStatus(Booking booking, BookingStatus newStatus, Long actorUserId,
                                Actor actor, String reason) {
        BookingStatus current = booking.getStatus();
        if (!TRANSITIONS.get(current).contains(newStatus)) {
            throw new BadRequestException(String.format(
                    "Invalid status transition from %s to %s", current, newStatus));
        }
        if (actor == Actor.CUSTOMER && newStatus != BookingStatus.CANCELLED) {
            throw new BadRequestException("Customers can only cancel bookings");
        }
        if (actor == Actor.VENDOR) {
            requireActiveVendor(booking.getVendor());
            if (newStatus == BookingStatus.CANCELLED && current != BookingStatus.PENDING) {
                throw new BadRequestException("Confirmed bookings can only be marked as completed");
            }
        }

        if (newStatus == BookingStatus.COMPLETED) {
            completePayment(booking);
            booking.setCompletedAt(AppTime.now());
        }
        if (newStatus == BookingStatus.CANCELLED) {
            booking.setCancelledAt(AppTime.now());
            booking.setCancelledBy(actorUserId);
            booking.setCancellationReason(reason);
            couponService.releaseUsage(booking.getId());
            voidPendingPayment(booking);
        }
        booking.setStatus(newStatus);
        booking = bookingRepository.save(booking);

        notifyStatus(booking, newStatus);

        Map<String, Object> audit = new HashMap<>();
        audit.put("previousStatus", current.toString());
        audit.put("newStatus", newStatus.toString());
        audit.put("updatedBy", actor.name().toLowerCase());
        audit.put("serviceId", booking.getService().getId());
        if (reason != null) {
            audit.put("reason", reason);
        }
        auditLogService.log("BOOKING", booking.getId(),
                newStatus == BookingStatus.CANCELLED ? "CANCEL" : "UPDATE_STATUS", actorUserId, audit);
        return booking;
    }

    // Completion needs the money: paid online already, or cash collected now
    private void completePayment(Booking booking) {
        if (booking.getPaymentStatus() == PaymentStatus.PAID) {
            return;
        }
        Payment payment = paymentRepository.findByBookingId(booking.getId()).orElse(null);
        boolean cashDue = payment != null && "PENDING".equals(payment.getPaymentStatus())
                && Payment.PaymentMethod.CASH_ON_DELIVERY.name().equals(payment.getPaymentMethod());
        // Older rows were marked SUCCESS without the booking being updated
        boolean alreadyPaid = payment != null && "SUCCESS".equals(payment.getPaymentStatus())
                && booking.getPaymentStatus() == PaymentStatus.UNPAID;
        if (cashDue) {
            payment.setPaymentStatus("SUCCESS");
            payment.setPaidAt(LocalDateTime.now());
            paymentRepository.save(payment);
        } else if (!alreadyPaid) {
            throw new BadRequestException("Cannot complete booking - payment not received");
        }
        booking.setPaymentStatus(PaymentStatus.PAID);
    }

    private void voidPendingPayment(Booking booking) {
        paymentRepository.findByBookingId(booking.getId())
                .filter(p -> "PENDING".equals(p.getPaymentStatus()))
                .ifPresent(p -> {
                    p.setPaymentStatus("FAILED");
                    paymentRepository.save(p);
                });
    }

    private void notifyStatus(Booking booking, BookingStatus status) {
        String name = serviceName(booking);
        String when = booking.getScheduledAt().format(DISPLAY_FORMAT);
        switch (status) {
            case CONFIRMED -> notifyCustomer(booking, "BOOKING_STATUS", "Booking Confirmed",
                    String.format("Your booking for %s has been confirmed. Scheduled for %s.", name, when));
            case COMPLETED -> notifyCustomer(booking, "BOOKING_STATUS", "Booking Completed",
                    String.format(BookingConstants.BOOKING_COMPLETED_NOTIFICATION, name));
            case CANCELLED -> notifyCustomer(booking, "BOOKING_CANCELLED", "Booking Cancelled",
                    String.format(BookingConstants.BOOKING_CANCELLED_NOTIFICATION, name, when));
            default -> {
            }
        }
    }

    /** A failed notification must not fail the booking operation */
    public void notifyCustomer(Booking booking, String type, String title, String message) {
        try {
            notificationService.createBookingNotification(booking, type, title, message);
        } catch (Exception e) {
            log.error("Failed to create {} notification for booking {}", type, booking.getId(), e);
        }
    }

    // ---------------------------------------------------------------- queries

    @Transactional(readOnly = true)
    public Booking getVisibleBooking(Long bookingId, String userEmail) {
        User user = requireUser(userEmail);
        Booking booking = requireBooking(bookingId);
        if (!booking.getUser().getId().equals(user.getId()) && !isVendorOf(booking, user.getId())) {
            throw new UnauthorizedException("Access denied");
        }
        return booking;
    }

    @Transactional(readOnly = true)
    public Page<Booking> customerBookings(String userEmail, BookingStatus status, LocalDate startDate,
                                          LocalDate endDate, String category, int page, int size) {
        User user = requireUser(userEmail);
        return bookingRepository.searchByCustomer(
                user.getId(),
                status != null ? EnumSet.of(status) : EnumSet.allOf(BookingStatus.class),
                startDate != null ? startDate.atStartOfDay() : LocalDate.of(1970, 1, 1).atStartOfDay(),
                endDate != null ? endDate.plusDays(1).atStartOfDay() : LocalDate.of(9999, 1, 1).atStartOfDay(),
                category != null ? category.toLowerCase() : "",
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)));
    }

    @Transactional(readOnly = true)
    public Map<String, Long> customerStatusCounts(String userEmail) {
        return toCounts(bookingRepository.countByStatusForCustomer(requireUser(userEmail).getId()));
    }

    @Transactional(readOnly = true)
    public List<BookingDto> vendorBookings(String userEmail, BookingStatus status) {
        User user = requireUser(userEmail);
        Vendor vendor = vendorRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Vendor profile not found"));
        return toVendorDtos(bookingRepository.findByVendorIdWithDetails(vendor.getId()).stream()
                .filter(b -> status == null || b.getStatus() == status)
                .toList());
    }

    /** Status name to number of bookings, plus ALL */
    public static Map<String, Long> toCounts(List<Object[]> rows) {
        Map<String, Long> counts = new LinkedHashMap<>();
        for (BookingStatus status : BookingStatus.values()) {
            counts.put(status.name(), 0L);
        }
        long total = 0;
        for (Object[] row : rows) {
            long count = ((Number) row[1]).longValue();
            counts.put(((BookingStatus) row[0]).name(), count);
            total += count;
        }
        counts.put("ALL", total);
        return counts;
    }

    // ---------------------------------------------------------------- mapping

    /** Refund share for a paid booking: by notice given when it was (or would be) cancelled */
    public static int refundPercentage(Booking booking) {
        // Cancelled by someone other than the customer: the customer gets everything back
        if (booking.getStatus() == BookingStatus.CANCELLED && booking.getCancelledBy() != null
                && !booking.getCancelledBy().equals(booking.getUser().getId())) {
            return 100;
        }
        LocalDateTime cancelledAt = booking.getCancelledAt() != null ? booking.getCancelledAt() : AppTime.now();
        long hours = java.time.Duration.between(cancelledAt, booking.getScheduledAt()).toHours();
        if (hours >= 24) {
            return 100;
        }
        return hours >= 12 ? 50 : 0;
    }

    public BookingDto toDto(Booking booking) {
        return map(booking, reviewRepository.existsByBookingId(booking.getId()));
    }

    /** Like {@link #toDto}, with one query for the reviews of the whole list */
    public List<BookingDto> toDtos(List<Booking> bookings) {
        if (bookings.isEmpty()) {
            return List.of();
        }
        Set<Long> reviewed = new HashSet<>(reviewRepository.findReviewedBookingIds(
                bookings.stream().map(Booking::getId).toList()));
        return bookings.stream().map(b -> map(b, reviewed.contains(b.getId()))).toList();
    }

    /** A booking as its vendor sees it */
    public BookingDto toVendorDto(Booking booking) {
        BookingDto dto = toDto(booking);
        dto.setVendorAmount(vendorAmount(booking));
        return dto;
    }

    public List<BookingDto> toVendorDtos(List<Booking> bookings) {
        List<BookingDto> dtos = toDtos(bookings);
        for (int i = 0; i < dtos.size(); i++) {
            dtos.get(i).setVendorAmount(vendorAmount(bookings.get(i)));
        }
        return dtos;
    }

    /** For an endpoint both sides use: the vendor's amount is added unless the viewer is the customer */
    public BookingDto toDtoFor(Booking booking, String viewerEmail) {
        return booking.getUser().getEmail().equals(viewerEmail) ? toDto(booking) : toVendorDto(booking);
    }

    /**
     * The vendor's share: what the customer paid without the platform's service fee.
     * Bookings made before the fee was charged have no price breakdown.
     */
    public static BigDecimal vendorAmount(Booking booking) {
        return booking.getPriceService() == null ? booking.getPriceTotal()
                : booking.getPriceService().subtract(
                        booking.getPriceDiscount() != null ? booking.getPriceDiscount() : BigDecimal.ZERO);
    }

    private BookingDto map(Booking booking, boolean reviewed) {
        BookingDto dto = new BookingDto();
        dto.setReviewed(reviewed);
        dto.setId(booking.getId());
        dto.setBookingReference(booking.getBookingReference());
        if (booking.getUser() != null) {
            dto.setUserId(booking.getUser().getId());
            dto.setUserName(booking.getUser().getFullName());
            dto.setUserEmail(booking.getUser().getEmail());
        }
        if (booking.getService() != null) {
            dto.setServiceId(booking.getService().getId());
            dto.setServiceName(serviceName(booking));
        }
        if (booking.getVendor() != null) {
            dto.setVendorId(booking.getVendor().getId());
            dto.setVendorName(booking.getVendor().getBusinessName());
        }
        dto.setScheduledAt(booking.getScheduledAt());
        if (booking.getScheduledAt() != null) {
            dto.setBookingDate(booking.getScheduledAt().toLocalDate());
            dto.setBookingTime(booking.getScheduledAt().toLocalTime());
        }
        dto.setStatus(booking.getStatus().toString());
        dto.setPaymentStatus(booking.getPaymentStatus() != null
                ? booking.getPaymentStatus().toString() : "UNPAID");
        dto.setPriceTotal(booking.getPriceTotal());
        dto.setTotalAmount(booking.getPriceTotal());
        dto.setPriceCurrency(booking.getPriceCurrency());

        // Bookings made before the fee was charged have no breakdown
        BigDecimal discount = booking.getPriceDiscount() != null ? booking.getPriceDiscount() : BigDecimal.ZERO;
        BigDecimal price = booking.getPriceService() != null
                ? booking.getPriceService() : booking.getPriceTotal().add(discount);
        dto.setServicePrice(price);
        dto.setDiscountAmount(discount);
        dto.setServiceFee(booking.getPriceTotal().subtract(price).add(discount));

        int percentage = 0;
        if (booking.getPaymentStatus() == PaymentStatus.PAID && booking.getStatus() != BookingStatus.COMPLETED
                && booking.getScheduledAt() != null) {
            percentage = refundPercentage(booking);
        }
        dto.setRefundPercentage(percentage);
        dto.setRefundableAmount(refundAmount(booking.getPriceTotal(), percentage));

        dto.setNotes(booking.getNotes());
        dto.setCreatedAt(booking.getCreatedAt());
        dto.setUpdatedAt(booking.getUpdatedAt());
        return dto;
    }

    public static BigDecimal refundAmount(BigDecimal total, int percentage) {
        return total.multiply(BigDecimal.valueOf(percentage))
                .divide(BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP);
    }

    // ---------------------------------------------------------------- lookups

    private static String serviceName(Booking booking) {
        return booking.getServiceNameAtBooking() != null
                ? booking.getServiceNameAtBooking() : booking.getService().getServiceName();
    }

    // A vendor record has its own id, so compare the id of the user who owns it.
    // Imported vendors may have no user account at all.
    private boolean isVendorOf(Booking booking, Long userId) {
        return booking.getVendor() != null
                && booking.getVendor().getUser() != null
                && booking.getVendor().getUser().getId().equals(userId);
    }

    public static void requireActiveVendor(Vendor vendor) {
        if (!Boolean.TRUE.equals(vendor.getIsActive())
                || vendor.getApprovalStatus() == Vendor.ApprovalStatus.SUSPENDED
                || vendor.getApprovalStatus() == Vendor.ApprovalStatus.REJECTED) {
            throw new UnauthorizedException("Your vendor account is not active. Please contact support.");
        }
    }

    public User requireUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    public Address requireAddress(Long addressId, User user) {
        return addressRepository.findByIdAndUser(addressId, user)
                .filter(a -> a.getDeletedAt() == null)
                .orElseThrow(() -> new BookingException("Address not found or does not belong to you"));
    }

    public Booking requireBooking(Long bookingId) {
        return bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
    }

    private Booking requireOwnBooking(Long bookingId, User user) {
        Booking booking = requireBooking(bookingId);
        if (!booking.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("Access denied");
        }
        return booking;
    }

    private com.bookkaro.model.Service requireService(Long serviceId) {
        return serviceRepository.findByIdWithVendor(serviceId)
                .orElseThrow(() -> new ResourceNotFoundException("Service not found"));
    }
}
