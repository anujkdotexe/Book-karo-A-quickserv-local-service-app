package com.bookkaro.service;

import com.bookkaro.model.Booking;
import com.bookkaro.repository.BookingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * In-app booking reminders. Lazy initialization is on for the application, so this
 * bean must opt out or its schedules are never registered.
 */
@Service
@Lazy(false)
@RequiredArgsConstructor
@Slf4j
public class BookingReminderService {

    private static final DateTimeFormatter DISPLAY_FORMAT = DateTimeFormatter.ofPattern("MMM dd, yyyy 'at' HH:mm");

    private final BookingRepository bookingRepository;
    private final BookingService bookingService;

    /** Bookings scheduled tomorrow, sent every day at 9 AM India time */
    @Scheduled(cron = "0 0 9 * * *", zone = AppTime.ZONE_ID)
    @Transactional
    public void sendDailyBookingReminders() {
        LocalDateTime from = AppTime.today().plusDays(1).atStartOfDay();
        send(from, from.plusDays(1), "You have a booking tomorrow");
    }

    /**
     * Bookings starting in about two hours. Runs every 15 minutes over adjoining
     * 15 minute windows, so any start time is matched exactly once.
     */
    @Scheduled(cron = "0 0/15 * * * *", zone = AppTime.ZONE_ID)
    @Transactional
    public void sendImmediateBookingReminders() {
        LocalDateTime now = AppTime.now().truncatedTo(ChronoUnit.MINUTES);
        LocalDateTime from = now.minusMinutes(now.getMinute() % 15).plusHours(2);
        send(from, from.plusMinutes(15), "Your booking starts in about 2 hours");
    }

    private void send(LocalDateTime from, LocalDateTime to, String lead) {
        List<Booking> bookings = bookingRepository.findActiveBetween(from, to);
        for (Booking booking : bookings) {
            bookingService.notifyCustomer(booking, "BOOKING_REMINDER", "Booking Reminder", String.format(
                    "%s: %s by %s on %s", lead, booking.getService().getServiceName(),
                    booking.getVendor().getBusinessName(), booking.getScheduledAt().format(DISPLAY_FORMAT)));
        }
        if (!bookings.isEmpty()) {
            log.info("Sent {} booking reminders", bookings.size());
        }
    }
}
