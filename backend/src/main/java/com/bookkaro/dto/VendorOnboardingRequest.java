package com.bookkaro.dto;

import com.bookkaro.validation.NoHtml;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** An application to become a vendor. Description and experience are optional. */
public record VendorOnboardingRequest(
        @NotBlank @Size(max = 255) @NoHtml String businessName,
        @NotBlank @Size(max = 200) @NoHtml String contactPerson,
        @NotBlank @Pattern(regexp = "\\+?[0-9 \\-]{7,20}", message = "Phone number is not valid") String phone,
        @NotBlank @Size(max = 100) @NoHtml String city,
        @NotBlank @Size(max = 100) @NoHtml String state,
        @NotBlank @Size(max = 255) @NoHtml String address,
        @NotBlank @Size(max = 20) @NoHtml String postalCode,
        @NotNull Long categoryId,
        @Size(max = 2000) @NoHtml String description,
        @Min(0) @Max(80) Integer yearsOfExperience) {
}
