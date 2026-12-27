package com.bookkaro.controller;

import com.bookkaro.dto.ApiResponse;
import com.bookkaro.dto.VendorOnboardingRequest;
import com.bookkaro.dto.VendorOnboardingStatus;
import com.bookkaro.security.CustomUserDetails;
import com.bookkaro.service.VendorOnboardingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * Applying to become a vendor. Unlike the rest of /vendor, open to any signed-in user.
 */
@RestController
@RequestMapping("/vendor/onboarding")
@RequiredArgsConstructor
public class VendorOnboardingController {

    private final VendorOnboardingService onboardingService;

    @GetMapping
    public ResponseEntity<ApiResponse<VendorOnboardingStatus>> status(Authentication authentication) {
        CustomUserDetails user = (CustomUserDetails) authentication.getPrincipal();
        return ResponseEntity.ok(ApiResponse.success("Onboarding status retrieved",
                onboardingService.status(user.getId())));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<VendorOnboardingStatus>> apply(
            @Valid @RequestBody VendorOnboardingRequest request,
            Authentication authentication) {
        CustomUserDetails user = (CustomUserDetails) authentication.getPrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Application submitted for review",
                        onboardingService.apply(user.getId(), request)));
    }
}
