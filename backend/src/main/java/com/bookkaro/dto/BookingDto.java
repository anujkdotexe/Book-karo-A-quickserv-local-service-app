package com.bookkaro.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

/**
 * DTO for booking information
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingDto {

    private Long id;
    private String bookingReference;
    private Long userId;
    private String userName;
    private String userEmail;
    private Long serviceId;
    private String serviceName;
    private Long vendorId;
    private String vendorName;
    private LocalDateTime scheduledAt;
    
    // Legacy fields for backward compatibility
    private LocalDate bookingDate;
    private LocalTime bookingTime;
    
    private String status;
    private String paymentStatus;
    private BigDecimal totalAmount;
    private BigDecimal priceTotal;
    private String priceCurrency;
    // Breakdown: priceTotal = servicePrice - discountAmount + serviceFee
    private BigDecimal servicePrice;
    private BigDecimal serviceFee;
    private BigDecimal discountAmount;
    // What a refund would return now; 0 when nothing is refundable
    private Integer refundPercentage;
    private BigDecimal refundableAmount;
    private String notes;
    // Whether this booking already has a review
    private boolean reviewed;
    // The vendor's earnings without the platform fee; only sent to the vendor
    @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
    private BigDecimal vendorAmount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

