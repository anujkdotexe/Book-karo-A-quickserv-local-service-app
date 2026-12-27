package com.bookkaro.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/** Fields an admin may set on an announcement. */
public record AnnouncementRequest(
        @NotBlank @Size(max = 200) String title,
        @NotBlank String content,
        @Size(max = 50) String announcementType,
        @Pattern(regexp = "ALL|USERS|VENDORS|ADMINS", message = "must be ALL, USERS, VENDORS or ADMINS") String audience,
        Integer priority,
        LocalDateTime startsAt,
        LocalDateTime endsAt,
        Boolean isActive) {
}
