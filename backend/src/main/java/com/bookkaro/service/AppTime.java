package com.bookkaro.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Booking times are wall-clock times in India, so "now" must be read in that zone
 * and not in whatever zone the server runs in.
 */
public final class AppTime {

    public static final String ZONE_ID = "Asia/Kolkata";
    private static final ZoneId ZONE = ZoneId.of(ZONE_ID);

    private AppTime() {
    }

    public static LocalDateTime now() {
        return LocalDateTime.now(ZONE);
    }

    public static LocalDate today() {
        return LocalDate.now(ZONE);
    }
}
