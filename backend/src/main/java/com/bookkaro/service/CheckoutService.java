package com.bookkaro.service;

import com.bookkaro.dto.BookingDto;
import com.bookkaro.dto.CheckoutRequest;
import com.bookkaro.dto.CheckoutResponse;
import com.bookkaro.dto.PaymentRequest;
import com.bookkaro.dto.PaymentResponse;
import com.bookkaro.exception.BadRequestException;
import com.bookkaro.exception.BookingException;
import com.bookkaro.exception.ConflictException;
import com.bookkaro.model.*;
import com.bookkaro.repository.BookingRepository;
import com.bookkaro.repository.CartItemRepository;
import com.bookkaro.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

/**
 * Turns the server side cart into bookings and takes payment in one transaction:
 * either everything is stored or nothing is.
 *
 * Idempotency needs no extra table: the booking references are derived from the
 * user and the idempotency key, so a repeated request finds its own bookings.
 */
@Service
@RequiredArgsConstructor
public class CheckoutService {

    private final CartItemRepository cartItemRepository;
    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final BookingService bookingService;
    private final PaymentService paymentService;
    private final CouponService couponService;
    private final PricingService pricingService;

    /** Price of the current cart, computed the way checkout charges it */
    @Transactional(readOnly = true)
    public CheckoutResponse quote(String userEmail, String couponCode) {
        User user = bookingService.requireUser(userEmail);
        List<CartItem> items = cartItemRepository.findWithDetailsByUserId(user.getId());
        BigDecimal itemsTotal = itemsTotal(items);
        BigDecimal fee = pricingService.serviceFee().multiply(BigDecimal.valueOf(items.size()));

        BigDecimal discount = BigDecimal.ZERO;
        String code = null;
        if (hasText(couponCode) && !items.isEmpty()) {
            CouponService.CouponValidationResult result = validCoupon(couponCode, itemsTotal, user);
            discount = result.getDiscountAmount();
            code = result.getCoupon().getCode();
        }

        return CheckoutResponse.builder()
                .bookingCount(items.size())
                .itemsTotal(itemsTotal)
                .serviceFeePerBooking(pricingService.serviceFee())
                .serviceFee(fee)
                .discountAmount(discount)
                .totalAmount(itemsTotal.subtract(discount).add(fee))
                .couponCode(code)
                .build();
    }

    @Transactional(isolation = Isolation.SERIALIZABLE)
    public CheckoutResponse checkout(CheckoutRequest request, LocalTime time, String userEmail) {
        User user = bookingService.requireUser(userEmail);
        String prefix = referencePrefix(user.getId(), request.getIdempotencyKey());

        List<Booking> earlier = bookingRepository.findByCheckoutReference(user.getId(), prefix);
        if (!earlier.isEmpty()) {
            return response(earlier, null, true);
        }

        PaymentRequest payment = paymentRequest(request);
        paymentService.validatePaymentMethodRequirements(payment);

        List<CartItem> items = cartItemRepository.findWithDetailsByUserId(user.getId());
        if (items.isEmpty()) {
            throw new BadRequestException("Your cart is empty");
        }
        Address address = bookingService.requireAddress(request.getAddressId(), user);

        // Every item is booked at the same time, so one vendor can only appear once
        Set<Long> vendorIds = new HashSet<>();
        LocalDateTime scheduledAt = null;
        for (CartItem item : items) {
            com.bookkaro.model.Service service = item.getService();
            scheduledAt = bookingService.validateSlot(
                    user, service, address, request.getBookingDate(), time, -1L);
            if (!vendorIds.add(service.getVendor().getId())) {
                throw new BookingException("Your cart has two services from "
                        + service.getVendor().getBusinessName()
                        + " for the same time. Please book them separately.");
            }
        }

        // The coupon applies once to the whole order, starting with the most expensive item
        List<CartItem> ordered = items.stream()
                .sorted(Comparator.comparing((CartItem i) -> i.getService().getPrice()).reversed())
                .toList();
        Coupon coupon = null;
        BigDecimal remaining = BigDecimal.ZERO;
        BigDecimal itemsTotal = itemsTotal(items);
        if (hasText(request.getCouponCode())) {
            CouponService.CouponValidationResult result = validCoupon(request.getCouponCode(), itemsTotal, user);
            coupon = result.getCoupon();
            remaining = result.getDiscountAmount();
        }

        BigDecimal fee = pricingService.serviceFee();
        BigDecimal total = itemsTotal.subtract(remaining)
                .add(fee.multiply(BigDecimal.valueOf(items.size())));
        if (request.getExpectedAmount() != null && request.getExpectedAmount().compareTo(total) != 0) {
            throw new ConflictException("The total has changed to " + total.toPlainString()
                    + ". Please review your cart and try again.");
        }

        // Charge once, before anything is written
        PaymentService.GatewayResult result = total.signum() == 0
                ? new PaymentService.GatewayResult(true, "FREE-" + UUID.randomUUID(), "Nothing to pay")
                : paymentService.charge(payment);
        if (!result.success()) {
            throw new BadRequestException("Payment failed: " + result.message());
        }

        List<Booking> bookings = new ArrayList<>();
        int number = 0;
        for (CartItem item : ordered) {
            number++;
            com.bookkaro.model.Service service = item.getService();
            BigDecimal discount = remaining.min(service.getPrice());
            remaining = remaining.subtract(discount);

            Booking booking = bookingService.saveNewBooking(user, service, address, scheduledAt,
                    request.getNotes(), discount, fee, prefix + number);
            if (discount.signum() > 0) {
                couponService.recordUsage(coupon, user, booking, service.getPrice(), discount);
            }
            // Transaction ids are unique per payment row
            paymentService.record(null, booking, user, payment.getMethod(), booking.getPriceTotal(),
                    new PaymentService.GatewayResult(true, result.transactionId() + "-" + number, result.message()));
            bookings.add(booking);
        }

        cartItemRepository.deleteAll(items);

        CheckoutResponse response = response(bookings, coupon != null ? coupon.getCode() : null, false);
        response.setMessage(result.message());
        return response;
    }

    private CheckoutResponse response(List<Booking> bookings, String couponCode, boolean replayed) {
        List<BookingDto> dtos = bookings.stream().map(bookingService::toDto).toList();
        List<PaymentResponse> payments = bookings.stream()
                .map(b -> paymentRepository.findByBookingId(b.getId()).orElse(null))
                .filter(Objects::nonNull)
                .map(p -> PaymentResponse.builder()
                        .paymentId(p.getId())
                        .bookingId(p.getBooking().getId())
                        .transactionId(p.getTransactionId())
                        .amount(p.getAmount())
                        .method(p.getPaymentMethod())
                        .status(p.getPaymentStatus())
                        .paymentDate(p.getPaidAt())
                        .build())
                .toList();

        return CheckoutResponse.builder()
                .bookings(dtos)
                .payments(payments)
                .bookingCount(dtos.size())
                .itemsTotal(sum(dtos.stream().map(BookingDto::getServicePrice).toList()))
                .serviceFee(sum(dtos.stream().map(BookingDto::getServiceFee).toList()))
                .discountAmount(sum(dtos.stream().map(BookingDto::getDiscountAmount).toList()))
                .totalAmount(sum(dtos.stream().map(BookingDto::getPriceTotal).toList()))
                .couponCode(couponCode)
                .replayed(replayed)
                .build();
    }

    private CouponService.CouponValidationResult validCoupon(String code, BigDecimal orderValue, User user) {
        CouponService.CouponValidationResult result =
                couponService.validateCoupon(code.trim().toUpperCase(), orderValue, user.getId());
        if (!result.isValid()) {
            throw new BookingException("Coupon validation failed: " + result.getMessage());
        }
        return result;
    }

    private static PaymentRequest paymentRequest(CheckoutRequest request) {
        PaymentRequest payment = new PaymentRequest();
        payment.setMethod(request.getMethod());
        payment.setUpiId(request.getUpiId());
        payment.setCardNumber(request.getCardNumber());
        payment.setCardHolderName(request.getCardHolderName());
        payment.setExpiryMonth(request.getExpiryMonth());
        payment.setExpiryYear(request.getExpiryYear());
        payment.setCvv(request.getCvv());
        payment.setBankCode(request.getBankCode());
        return payment;
    }

    private static BigDecimal itemsTotal(List<CartItem> items) {
        return sum(items.stream().map(i -> i.getService().getPrice()).toList());
    }

    private static BigDecimal sum(List<BigDecimal> values) {
        return values.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private static String referencePrefix(Long userId, String key) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest((userId + ":" + key).getBytes(StandardCharsets.UTF_8));
            return "BK-C-" + HexFormat.of().formatHex(hash, 0, 12) + "-";
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
