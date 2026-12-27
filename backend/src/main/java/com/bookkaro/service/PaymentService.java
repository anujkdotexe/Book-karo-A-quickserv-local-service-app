package com.bookkaro.service;

import com.bookkaro.dto.PaymentRequest;
import com.bookkaro.dto.PaymentResponse;
import com.bookkaro.exception.BadRequestException;
import com.bookkaro.exception.ConflictException;
import com.bookkaro.exception.ResourceNotFoundException;
import com.bookkaro.exception.UnauthorizedException;
import com.bookkaro.model.Booking;
import com.bookkaro.model.Payment;
import com.bookkaro.model.User;
import com.bookkaro.repository.BookingRepository;
import com.bookkaro.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final MockPaymentGateway mockPaymentGateway;
    private final BookingService bookingService;

    @Transactional(isolation = org.springframework.transaction.annotation.Isolation.SERIALIZABLE)
    public PaymentResponse processPayment(PaymentRequest request, User user) {
        validatePaymentMethodRequirements(request);

        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        if (!booking.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("Unauthorized to pay for this booking");
        }

        if (booking.getStatus() == Booking.BookingStatus.CANCELLED
                || booking.getStatus() == Booking.BookingStatus.NO_SHOW) {
            throw new BadRequestException("Cannot pay for a cancelled booking");
        }

        if (booking.getStatus() == Booking.BookingStatus.COMPLETED) {
            throw new BadRequestException("Booking already completed");
        }

        // A booking has one payment row. A failed attempt, or cash not yet collected, may be retried.
        Payment payment = paymentRepository.findByBookingId(booking.getId()).orElse(null);
        if (payment != null) {
            boolean retryable = "FAILED".equals(payment.getPaymentStatus())
                    || ("PENDING".equals(payment.getPaymentStatus())
                        && request.getMethod() != Payment.PaymentMethod.CASH_ON_DELIVERY);
            if (!retryable) {
                throw new ConflictException("Payment already processed for this booking");
            }
        }

        if (request.getAmount().compareTo(booking.getPriceTotal()) != 0) {
            throw new BadRequestException("Payment amount does not match booking total");
        }

        if (request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Payment amount must be greater than zero");
        }

        GatewayResult result = charge(request);
        payment = record(payment, booking, user, request.getMethod(), request.getAmount(), result);

        return convertToResponse(payment, result.message());
    }

    /** Outcome of charging a payment method, before anything is stored */
    public record GatewayResult(boolean success, String transactionId, String message) {
    }

    public GatewayResult charge(PaymentRequest request) {
        if (request.getMethod() == Payment.PaymentMethod.CASH_ON_DELIVERY) {
            return new GatewayResult(true, "COD-" + java.util.UUID.randomUUID(),
                    "Booking confirmed. Payment will be collected on delivery");
        }
        Map<String, Object> response =
                mockPaymentGateway.processPayment(request.getMethod(), buildPaymentDetails(request));
        return new GatewayResult((boolean) response.get("success"),
                (String) response.get("transactionId"), (String) response.get("message"));
    }

    /**
     * Store the outcome on the payment and the booking. Cash on delivery stays
     * unpaid until the vendor completes the booking.
     */
    public Payment record(Payment payment, Booking booking, User user, Payment.PaymentMethod method,
                          BigDecimal amount, GatewayResult result) {
        if (payment == null) {
            payment = Payment.builder().booking(booking).user(user).build();
        }
        payment.setPaymentMethod(method.name());
        payment.setAmount(amount);

        if (!result.success()) {
            payment.setPaymentStatus("FAILED");
            bookingService.notifyCustomer(booking, "PAYMENT_STATUS", "Payment Failed", String.format(
                    "Payment for booking %s failed: %s. You can try again.",
                    booking.getBookingReference(), result.message()));
            return paymentRepository.save(payment);
        }

        boolean cash = method == Payment.PaymentMethod.CASH_ON_DELIVERY;
        payment.setPaymentStatus(cash ? "PENDING" : "SUCCESS");
        payment.setTransactionId(result.transactionId());
        payment.setPaidAt(cash ? null : LocalDateTime.now());
        payment = paymentRepository.save(payment);

        booking.setPaymentMethod(method.name());
        booking.setPaymentStatus(cash ? Booking.PaymentStatus.UNPAID : Booking.PaymentStatus.PAID);
        booking.setStatus(Booking.BookingStatus.CONFIRMED);
        bookingRepository.save(booking);

        bookingService.notifyCustomer(booking, "PAYMENT_STATUS",
                cash ? "Booking Confirmed" : "Payment Received",
                String.format(cash ? "Booking %2$s is confirmed. Rs. %1$s is payable in cash on delivery."
                        : "We received Rs. %1$s for booking %2$s.", amount.toPlainString(), booking.getBookingReference()));
        return payment;
    }

    public List<PaymentResponse> getUserPayments(User user) {
        List<Payment> payments = paymentRepository.findByUserOrderByCreatedAtDesc(user);
        return payments.stream()
                .map(p -> convertToResponse(p, null))
                .collect(Collectors.toList());
    }

    public PaymentResponse getPaymentByBookingId(Long bookingId, User requestingUser) {
        Payment payment = paymentRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found for booking"));

        if (!payment.getUser().getId().equals(requestingUser.getId())) {
            throw new UnauthorizedException("Access denied: You can only view your own payments");
        }

        return convertToResponse(payment, null);
    }

    // Private helper methods

    private Map<String, String> buildPaymentDetails(PaymentRequest request) {
        Map<String, String> details = new HashMap<>();
        
        switch (request.getMethod()) {
            case UPI:
                details.put("upiId", request.getUpiId());
                break;
            case CREDIT_CARD:
            case DEBIT_CARD:
                details.put("cardNumber", request.getCardNumber());
                details.put("cardHolder", request.getCardHolderName());
                details.put("expiry", request.getExpiryMonth() + "/" + request.getExpiryYear());
                details.put("cvv", request.getCvv());
                break;
            case NET_BANKING:
                details.put("bankCode", request.getBankCode());
                break;
            case WALLET:
                // Wallet details handled separately
                break;
            case CASH_ON_DELIVERY:
                // No additional details needed
                break;
        }
        
        return details;
    }

    public void validatePaymentMethodRequirements(PaymentRequest request) {
        switch (request.getMethod()) {
            case UPI:
                if (request.getUpiId() == null || request.getUpiId().trim().isEmpty()) {
                    throw new BadRequestException("UPI ID is required for UPI payment");
                }
                break;
            case CREDIT_CARD:
            case DEBIT_CARD:
                if (request.getCardNumber() == null || request.getCardNumber().trim().isEmpty()) {
                    throw new BadRequestException("Card number is required for card payment");
                }
                if (request.getCardHolderName() == null || request.getCardHolderName().trim().isEmpty()) {
                    throw new BadRequestException("Card holder name is required for card payment");
                }
                if (request.getExpiryMonth() == null || request.getExpiryMonth().trim().isEmpty()) {
                    throw new BadRequestException("Expiry month is required for card payment");
                }
                if (request.getExpiryYear() == null || request.getExpiryYear().trim().isEmpty()) {
                    throw new BadRequestException("Expiry year is required for card payment");
                }
                if (request.getCvv() == null || request.getCvv().trim().isEmpty()) {
                    throw new BadRequestException("CVV is required for card payment");
                }
                // Validate card expiry date
                try {
                    int month = Integer.parseInt(request.getExpiryMonth());
                    int year = Integer.parseInt(request.getExpiryYear());
                    int currentYear = java.time.Year.now().getValue();
                    int currentMonth = java.time.LocalDate.now().getMonthValue();
                    
                    if (year < currentYear || (year == currentYear && month < currentMonth)) {
                        throw new BadRequestException("Card has expired");
                    }
                } catch (NumberFormatException e) {
                    throw new BadRequestException("Invalid expiry date format");
                }
                break;
            case NET_BANKING:
                if (request.getBankCode() == null || request.getBankCode().trim().isEmpty()) {
                    throw new BadRequestException("Bank code is required for net banking payment");
                }
                break;
            case WALLET:
                // There are no wallet balances to charge
                throw new BadRequestException("Wallet payments are not available");
            case CASH_ON_DELIVERY:
                // No validation required for COD
                break;
        }
    }

    private PaymentResponse convertToResponse(Payment payment, String customMessage) {
        return PaymentResponse.builder()
                .paymentId(payment.getId())
                .bookingId(payment.getBooking() != null ? payment.getBooking().getId() : null)
                .transactionId(payment.getTransactionId())
                .amount(payment.getAmount())
                .method(payment.getPaymentMethod())
                .status(payment.getPaymentStatus())
                .message(customMessage != null ? customMessage : "Payment " + payment.getPaymentStatus().toLowerCase())
                .paymentDate(payment.getPaidAt())
                .build();
    }
}
