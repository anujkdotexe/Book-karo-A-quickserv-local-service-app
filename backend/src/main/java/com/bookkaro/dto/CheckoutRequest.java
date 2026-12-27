package com.bookkaro.dto;

import com.bookkaro.model.Payment;
import com.bookkaro.validation.NoHtml;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Cart checkout: booking details plus payment details, with the same rules as PaymentRequest.
 */
@Data
public class CheckoutRequest {

    /** Generate once per checkout attempt and reuse it when retrying */
    @NotBlank(message = "Idempotency key is required")
    @Size(min = 8, max = 100, message = "Idempotency key must be 8 to 100 characters")
    private String idempotencyKey;

    @NotNull(message = "Address ID is required")
    private Long addressId;

    @NotNull(message = "Booking date is required")
    private LocalDate bookingDate;

    @NotBlank(message = "Booking time is required")
    private String bookingTime;

    @Size(max = 500, message = "Notes cannot exceed 500 characters")
    @NoHtml(message = "Notes contains invalid HTML/script tags")
    private String notes;

    @Size(max = 50, message = "Coupon code cannot exceed 50 characters")
    private String couponCode;

    /** Total shown to the customer; checkout is refused if the server total differs */
    private BigDecimal expectedAmount;

    @NotNull(message = "Payment method is required")
    private Payment.PaymentMethod method;

    @Pattern(regexp = "^[a-zA-Z0-9.\\-_]{2,}@[a-zA-Z]{2,}$",
             message = "Invalid UPI ID format. Expected format: username@bank")
    private String upiId;

    @Pattern(regexp = "^[0-9]{13,19}$", message = "Card number must be 13-19 digits")
    private String cardNumber;

    @Size(min = 2, max = 100, message = "Card holder name must be between 2 and 100 characters")
    private String cardHolderName;

    @Pattern(regexp = "^(0[1-9]|1[0-2])$", message = "Expiry month must be between 01 and 12")
    private String expiryMonth;

    @Pattern(regexp = "^20[2-9][0-9]$", message = "Expiry year must be a valid year (2020-2099)")
    private String expiryYear;

    @Pattern(regexp = "^[0-9]{3,4}$", message = "CVV must be 3 or 4 digits")
    private String cvv;

    @Size(min = 2, max = 50, message = "Bank code must be between 2 and 50 characters")
    private String bankCode;
}
