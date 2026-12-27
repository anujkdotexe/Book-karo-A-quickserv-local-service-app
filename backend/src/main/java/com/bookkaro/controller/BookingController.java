package com.bookkaro.controller;

import com.bookkaro.dto.*;
import com.bookkaro.exception.ConflictException;
import com.bookkaro.model.Booking;
import com.bookkaro.model.Booking.BookingStatus;
import com.bookkaro.service.BookingService;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

@RestController
@RequestMapping("/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    public ResponseEntity<ApiResponse<BookingDto>> createBooking(
            @Valid @RequestBody CreateBookingRequest request,
            Authentication authentication) {

        LocalTime bookingTime = parseBookingTime(request.getBookingTime());
        Booking booking = retryable(() -> bookingService.createBooking(
                request.getServiceId(),
                request.getAddressId(),
                request.getBookingDate(),
                bookingTime,
                request.getCouponCode(),
                authentication.getName(),
                request.getNotes()));

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Booking created successfully", bookingService.toDto(booking)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> getUserBookings(
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {

        Page<Booking> bookings = bookingService.customerBookings(
                authentication.getName(), status, null, null, null, page, size);

        Map<String, Object> response = new HashMap<>();
        response.put("content", bookingService.toDtos(bookings.getContent()));
        response.put("currentPage", bookings.getNumber());
        response.put("totalPages", bookings.getTotalPages());
        response.put("totalElements", bookings.getTotalElements());
        response.put("size", bookings.getSize());

        return ResponseEntity.ok(ApiResponse.success("Bookings retrieved successfully", response));
    }

    /**
     * Number of bookings per status for the current customer
     * GET /bookings/counts
     */
    @GetMapping("/counts")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getStatusCounts(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("Booking counts retrieved successfully",
                bookingService.customerStatusCounts(authentication.getName())));
    }

    /**
     * Booking history with filters
     * GET /bookings/history?status=CONFIRMED&startDate=2025-01-01&endDate=2025-12-31&category=Plumbing&page=0&size=10
     */
    @GetMapping("/history")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getBookingHistory(
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {

        Page<Booking> bookings = bookingService.customerBookings(
                authentication.getName(), status, startDate, endDate, category, page, size);

        Map<String, Object> response = new HashMap<>();
        response.put("bookings", bookingService.toDtos(bookings.getContent()));
        response.put("totalElements", bookings.getTotalElements());
        response.put("totalPages", bookings.getTotalPages());
        response.put("currentPage", bookings.getNumber());
        response.put("pageSize", bookings.getSize());

        return ResponseEntity.ok(ApiResponse.success("Booking history retrieved successfully", response));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BookingDto>> getBookingById(
            @PathVariable Long id,
            Authentication authentication) {

        Booking booking = bookingService.getVisibleBooking(id, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Booking retrieved successfully",
                bookingService.toDtoFor(booking, authentication.getName())));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<ApiResponse<BookingDto>> updateBookingStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateBookingStatusRequest request,
            Authentication authentication) {

        Booking booking = bookingService.changeStatusAsUser(id, authentication.getName(), request.getStatus());
        return ResponseEntity.ok(ApiResponse.success("Booking status updated successfully",
                bookingService.toDtoFor(booking, authentication.getName())));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> cancelBooking(
            @PathVariable Long id,
            Authentication authentication) {

        bookingService.cancelAsCustomer(id, authentication.getName(), "Customer cancellation");
        return ResponseEntity.ok(ApiResponse.success("Booking cancelled successfully", null));
    }

    /**
     * Cancel a booking, with an optional reason
     * PUT /bookings/{id}/cancel
     */
    @PutMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<Map<String, Object>>> cancelBookingWithRefund(
            @PathVariable Long id,
            @RequestBody(required = false) CancelBookingRequest request,
            Authentication authentication) {

        String reason = request != null && request.getReason() != null && !request.getReason().isBlank()
                ? request.getReason() : "Customer cancelled";
        Booking booking = bookingService.cancelAsCustomer(id, authentication.getName(), reason);
        BookingDto dto = bookingService.toDto(booking);

        Map<String, Object> response = new HashMap<>();
        response.put("bookingId", booking.getId());
        response.put("status", "CANCELLED");
        response.put("refundPercentage", dto.getRefundPercentage());
        response.put("refundableAmount", dto.getRefundableAmount());
        response.put("message", "Booking cancelled successfully. To request a refund, please visit the Refunds section.");

        return ResponseEntity.ok(ApiResponse.success("Booking cancelled successfully", response));
    }

    /**
     * Reschedule booking
     * PUT /bookings/{id}/reschedule
     */
    @PutMapping("/{id}/reschedule")
    public ResponseEntity<ApiResponse<BookingDto>> rescheduleBooking(
            @PathVariable Long id,
            @Valid @RequestBody RescheduleBookingRequest request,
            Authentication authentication) {

        Booking booking = retryable(() -> bookingService.reschedule(id, authentication.getName(),
                request.getBookingDate(), request.getBookingTime(), request.getReason()));
        return ResponseEntity.ok(ApiResponse.success("Booking rescheduled successfully",
                bookingService.toDto(booking)));
    }

    /**
     * Get available time slots for a service on a specific date
     * GET /bookings/services/{serviceId}/availability?date=2025-01-15
     */
    @GetMapping("/services/{serviceId}/availability")
    public ResponseEntity<ApiResponse<List<AvailableSlot>>> getServiceAvailability(
            @PathVariable Long serviceId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {

        return ResponseEntity.ok(ApiResponse.success("Availability retrieved successfully",
                bookingService.availableSlots(serviceId, date)));
    }

    @GetMapping("/vendor")
    public ResponseEntity<ApiResponse<List<BookingDto>>> getVendorBookings(
            @RequestParam(required = false) BookingStatus status,
            Authentication authentication) {

        return ResponseEntity.ok(ApiResponse.success("Vendor bookings retrieved successfully",
                bookingService.vendorBookings(authentication.getName(), status)));
    }

    /**
     * Repeat/Clone a previous booking with new date/time
     * POST /bookings/{id}/repeat
     */
    @PostMapping("/{id}/repeat")
    public ResponseEntity<ApiResponse<BookingDto>> repeatBooking(
            @PathVariable Long id,
            @Valid @RequestBody RepeatBookingRequest request,
            Authentication authentication) {

        LocalTime bookingTime = parseBookingTime(request.getBookingTime());
        Booking booking = retryable(() -> bookingService.repeat(id, authentication.getName(),
                request.getBookingDate(), bookingTime, request.getNotes()));

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Booking repeated successfully. Please proceed to payment.",
                        bookingService.toDto(booking)));
    }

    // Serializable transactions can lose a race; report that as a retryable conflict
    private static <T> T retryable(Supplier<T> action) {
        try {
            return action.get();
        } catch (ConcurrencyFailureException e) {
            throw new ConflictException("That time slot was just updated. Please try again.");
        }
    }

    /**
     * Parse booking time from various formats:
     * - "10:00 AM" or "2:30 PM" (12-hour format with AM/PM)
     * - "14:30" or "09:00" (24-hour format)
     */
    static LocalTime parseBookingTime(String timeStr) {
        if (timeStr == null || timeStr.trim().isEmpty()) {
            throw new IllegalArgumentException("Booking time cannot be empty");
        }

        timeStr = timeStr.trim().toUpperCase();

        try {
            if (timeStr.contains("AM") || timeStr.contains("PM")) {
                boolean isPM = timeStr.contains("PM");
                timeStr = timeStr.replace("AM", "").replace("PM", "").trim();

                String[] parts = timeStr.split(":");
                int hour = Integer.parseInt(parts[0].trim());
                int minute = parts.length > 1 ? Integer.parseInt(parts[1].trim()) : 0;

                if (isPM && hour != 12) {
                    hour += 12;
                } else if (!isPM && hour == 12) {
                    hour = 0;
                }

                return LocalTime.of(hour, minute);
            }
            // LocalTime.parse needs a two digit hour; "9:30" is accepted too
            return LocalTime.parse(timeStr.indexOf(':') == 1 ? "0" + timeStr : timeStr);
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid booking time format: " + timeStr +
                ". Expected format: '10:00 AM', '2:30 PM', or '14:30'");
        }
    }
}
