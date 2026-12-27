package com.bookkaro.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/** Fields an admin may set on a banner. "target" is the link target, "position" the place on the site. */
public record BannerRequest(
        @NotBlank @Size(max = 255) String title,
        @NotBlank @Size(max = 500) String imageUrl,
        @Size(max = 500) String linkUrl,
        @Pattern(regexp = "_self|_blank", message = "Target must be _self or _blank") String target,
        @Size(max = 20) String position,
        Integer displayOrder,
        @JsonAlias("startDate") LocalDateTime startsAt,
        @JsonAlias("endDate") LocalDateTime endsAt,
        Boolean isActive) {
}
