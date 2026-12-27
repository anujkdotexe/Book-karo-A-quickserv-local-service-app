package com.bookkaro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

/** Result of a cart checkout; a quote has the amounts only */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CheckoutResponse {

    private List<BookingDto> bookings;
    private List<PaymentResponse> payments;
    private int bookingCount;
    private BigDecimal itemsTotal;
    private BigDecimal serviceFeePerBooking;
    private BigDecimal serviceFee;
    private BigDecimal discountAmount;
    private BigDecimal totalAmount;
    private String couponCode;
    private String message;
    /** True when this key had already been processed and nothing new was charged */
    private boolean replayed;
}
