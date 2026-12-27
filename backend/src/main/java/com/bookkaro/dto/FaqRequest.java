package com.bookkaro.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Fields an admin may set on an FAQ. Null optional fields keep their current or default value. */
public record FaqRequest(
        @NotBlank @Size(max = 500) String question,
        @NotBlank String answer,
        @NotBlank @Size(max = 100) String category,
        Integer displayOrder,
        Boolean isActive) {
}
