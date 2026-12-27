package com.bookkaro.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Weekly availability slot, in the shape the vendor availability page sends */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VendorAvailabilityDto {

    private Long id;

    @NotBlank(message = "Day of week is required")
    @Pattern(regexp = "MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUNDAY",
             message = "Day of week must be MONDAY to SUNDAY")
    private String dayOfWeek;

    @NotBlank(message = "Start time is required")
    @Pattern(regexp = "^([01][0-9]|2[0-3]):[0-5][0-9](:00)?$", message = "Start time must be HH:mm")
    private String startTime;

    @NotBlank(message = "End time is required")
    @Pattern(regexp = "^([01][0-9]|2[0-3]):[0-5][0-9](:00)?$", message = "End time must be HH:mm")
    private String endTime;

    private Boolean isAvailable;

    @Size(max = 500, message = "Note cannot exceed 500 characters")
    private String specialNote;
}
