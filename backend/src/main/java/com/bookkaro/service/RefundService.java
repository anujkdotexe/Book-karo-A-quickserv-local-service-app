package com.bookkaro.service;

import com.bookkaro.dto.RefundRequestDto;
import com.bookkaro.dto.RefundResponseDto;
import com.bookkaro.exception.BadRequestException;
import com.bookkaro.exception.ConflictException;
import com.bookkaro.exception.ResourceNotFoundException;
import com.bookkaro.exception.UnauthorizedException;
import com.bookkaro.model.Booking;
import com.bookkaro.model.Payment;
import com.bookkaro.model.Refund;
import com.bookkaro.repository.BookingRepository;
import com.bookkaro.repository.PaymentRepository;
import com.bookkaro.repository.RefundRepository;
import com.bookkaro.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class RefundService {

    private final RefundRepository refundRepository;
    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final BookingService bookingService;

    /**
     * Request a refund for a paid booking, cancelled or not. The share depends on the
     * notice given: 24 hours or more 100%, 12 hours or more 50%, otherwise nothing.
     * A rejected request can be made again.
     */
    public RefundResponseDto requestRefund(String userEmail, RefundRequestDto request) {
        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        if (!booking.getUser().getEmail().equals(userEmail)) {
            throw new UnauthorizedException("You can only request refunds for your own bookings");
        }

        if (booking.getStatus() == Booking.BookingStatus.COMPLETED
                || booking.getStatus() == Booking.BookingStatus.NO_SHOW) {
            throw new BadRequestException("Cannot refund completed bookings");
        }

        if (booking.getPaymentStatus() == Booking.PaymentStatus.REFUNDED
                || booking.getPaymentStatus() == Booking.PaymentStatus.PARTIAL) {
            throw new ConflictException("This booking has already been refunded");
        }

        // Cash that was never collected has a PENDING payment, so there is nothing to return
        Payment payment = paymentRepository.findByBookingId(booking.getId())
                .filter(p -> "SUCCESS".equals(p.getPaymentStatus()))
                .orElseThrow(() -> new BadRequestException("Cannot request a refund for an unpaid booking"));

        Refund refund = refundRepository.findByBookingId(booking.getId()).orElse(null);
        if (refund != null && refund.getStatus() != Refund.RefundStatus.REJECTED) {
            throw new ConflictException("Refund request already exists for this booking");
        }

        BigDecimal refundAmount = BookingService.refundAmount(
                booking.getPriceTotal(), BookingService.refundPercentage(booking));
        if (refundAmount.signum() == 0) {
            throw new BadRequestException("No refund available. Cancellations must be made at least 12 hours before booking time.");
        }

        if (refund == null) {
            refund = new Refund();
            refund.setBooking(booking);
        }
        refund.setPayment(payment);
        refund.setAmount(refundAmount);
        refund.setReason(request.getReason());
        refund.setStatus(Refund.RefundStatus.PENDING);
        refund.setRequestedAt(LocalDateTime.now());
        refund.setProcessedAt(null);

        Refund savedRefund = refundRepository.save(refund);
        bookingService.notifyCustomer(booking, "REFUND_STATUS", "Refund Requested", String.format(
                "Your refund request of Rs. %s for booking %s is under review.",
                refundAmount.toPlainString(), booking.getBookingReference()));
        log.info("Refund request created for booking {}", booking.getId());

        return mapToDto(savedRefund);
    }

    public List<RefundResponseDto> getUserRefunds(String userEmail) {
        List<Refund> refunds = refundRepository.findByBooking_User_Email(userEmail);
        return refunds.stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    public RefundResponseDto getRefundByBooking(Long bookingId) {
        Refund refund = refundRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("No refund found for this booking"));
        return mapToDto(refund);
    }

    public Page<RefundResponseDto> getAllRefunds(Refund.RefundStatus status, Pageable pageable) {
        Page<Refund> refunds;
        if (status != null) {
            refunds = refundRepository.findByStatus(status, pageable);
        } else {
            refunds = refundRepository.findAll(pageable);
        }
        return refunds.map(this::mapToDto);
    }

    public RefundResponseDto approveRefund(Long refundId, String adminEmail) {
        Refund refund = refundRepository.findById(refundId)
                .orElseThrow(() -> new ResourceNotFoundException("Refund not found"));

        if (refund.getStatus() != Refund.RefundStatus.PENDING) {
            throw new BadRequestException("Only pending refunds can be approved");
        }

        Booking booking = refund.getBooking();
        if (booking.getStatus() == Booking.BookingStatus.COMPLETED) {
            throw new BadRequestException("The service was completed after this request. Reject it instead.");
        }

        LocalDateTime now = LocalDateTime.now();
        refund.setStatus(Refund.RefundStatus.COMPLETED);
        refund.setProcessedAt(now);
        refund.setProcessorTransactionId("RFD-" + java.util.UUID.randomUUID());

        Payment payment = refund.getPayment();
        boolean full = refund.getAmount().compareTo(payment.getAmount()) >= 0;
        // A partly refunded payment stays SUCCESS; refundedAt and the refund row record the rest
        if (full) {
            payment.setPaymentStatus("REFUNDED");
        }
        payment.setRefundedAt(now);
        paymentRepository.save(payment);
        booking.setPaymentStatus(full ? Booking.PaymentStatus.REFUNDED : Booking.PaymentStatus.PARTIAL);
        bookingRepository.save(booking);

        if (booking.getStatus() != Booking.BookingStatus.CANCELLED
                && booking.getStatus() != Booking.BookingStatus.NO_SHOW) {
            Long adminId = userRepository.findByEmail(adminEmail)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found"))
                    .getId();
            bookingService.cancel(booking, adminId, BookingService.Actor.ADMIN, "Refund approved");
        }

        Refund savedRefund = refundRepository.save(refund);
        bookingService.notifyCustomer(booking, "REFUND_STATUS", "Refund Processed", String.format(
                "Rs. %s has been refunded for booking %s.",
                refund.getAmount().toPlainString(), booking.getBookingReference()));
        log.info("Refund {} approved for booking {}", refundId, booking.getId());

        return mapToDto(savedRefund);
    }

    public RefundResponseDto rejectRefund(Long refundId, String adminEmail, String reason) {
        Refund refund = refundRepository.findById(refundId)
                .orElseThrow(() -> new ResourceNotFoundException("Refund not found"));
        
        if (refund.getStatus() != Refund.RefundStatus.PENDING) {
            throw new BadRequestException("Only pending refunds can be rejected");
        }
        
        refund.setStatus(Refund.RefundStatus.REJECTED);
        refund.setProcessedAt(LocalDateTime.now());
        refund.setUpdatedAt(LocalDateTime.now());
        
        if (reason != null && !reason.isBlank()) {
            String combined = refund.getReason() + " [Admin: " + reason + "]";
            refund.setReason(combined.length() > 500 ? combined.substring(0, 500) : combined);
        }
        
        Refund savedRefund = refundRepository.save(refund);
        bookingService.notifyCustomer(refund.getBooking(), "REFUND_STATUS", "Refund Rejected", String.format(
                "Your refund request for booking %s was rejected.", refund.getBooking().getBookingReference()));
        log.info("Refund {} rejected by admin {}", refundId, adminEmail);
        
        return mapToDto(savedRefund);
    }

    private RefundResponseDto mapToDto(Refund refund) {
        Booking booking = refund.getBooking();
        
        RefundResponseDto dto = new RefundResponseDto();
        dto.setId(refund.getId());
        dto.setBookingId(booking.getId());
        dto.setAmount(refund.getAmount());
        dto.setReason(refund.getReason());
        dto.setStatus(refund.getStatus().name());
        if (refund.getPayment() != null) {
            dto.setPaymentId(refund.getPayment().getId());
        }
        dto.setProcessedAt(refund.getProcessedAt());
        dto.setCreatedAt(refund.getCreatedAt());
        dto.setUpdatedAt(refund.getUpdatedAt());
        dto.setServiceName(booking.getService().getServiceName());
        dto.setBookingDate(booking.getScheduledAt().toLocalDate());
        dto.setCustomerName(booking.getUser().getFirstName() + " " + booking.getUser().getLastName());
        dto.setCustomerEmail(booking.getUser().getEmail());
        
        return dto;
    }
}
