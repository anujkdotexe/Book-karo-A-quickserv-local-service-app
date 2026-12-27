package com.bookkaro.dto;

/** status is NONE, PENDING, APPROVED, REJECTED or SUSPENDED; reason is set for the last two */
public record VendorOnboardingStatus(String status, String reason) {
}
