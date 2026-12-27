package com.bookkaro;

import com.bookkaro.model.Booking;
import com.bookkaro.model.User;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpMethod.*;

class BookingTest extends IntegrationTest {

    @Test
    void totalIsPricePlusServiceFee() throws Exception {
        Booking booking = booking(booked(service(1000)));

        assertThat(booking.getStatus()).isEqualTo(Booking.BookingStatus.PENDING);
        assertThat(booking.getPaymentStatus()).isEqualTo(Booking.PaymentStatus.UNPAID);
        // No setting stored, so the default fee of 99 applies
        assertThat(booking.getPriceTotal()).isEqualByComparingTo("1099");
    }

    @Test
    void rejectsPastTimesAndTimesOutsideTheVendorsHours() throws Exception {
        var service = service(500);

        assertThat(book(token, service, address, inDays(-1), "10:00", null).status()).isEqualTo(400);
        assertThat(book(token, service, address, inDays(120), "10:00", null).status()).isEqualTo(400);
        assertThat(book(token, service, address, inDays(3), "22:00", null).status()).isEqualTo(409);
        assertThat(bookings.findByServiceIdIn(java.util.List.of(service.getId()))).isEmpty();
    }

    @Test
    void rejectsUnapprovedServicesAndOtherCities() throws Exception {
        var pending = service(500);
        pending.setApprovalStatus(com.bookkaro.model.Service.ApprovalStatus.PENDING);
        services.save(pending);
        assertThat(book(token, pending, address, inDays(3), "10:00", null).status()).isEqualTo(400);

        address.setCity("Mumbai");
        addresses.save(address);
        assertThat(book(token, service(500), address, inDays(3), "10:00", null).status()).isEqualTo(400);
    }

    @Test
    void aVendorSlotIsBookedOnce() throws Exception {
        var service = service(500);
        booked(service);

        User other = user(User.UserRole.USER);
        Response second = book(tokenFor(other), service, addressFor(other), inDays(3), "10:00", null);

        assertThat(second.status()).isEqualTo(400);
        assertThat(second.message()).contains("already booked");
    }

    @Test
    void cancellingFreesTheSlot() throws Exception {
        var service = service(500);
        long id = booked(service);

        assertThat(call(PUT, "/bookings/" + id + "/cancel", token, null).status()).isEqualTo(200);

        assertThat(booking(id).getStatus()).isEqualTo(Booking.BookingStatus.CANCELLED);
        assertThat(booked(service)).isNotEqualTo(id);
    }

    @Test
    void rescheduleMovesTheBooking() throws Exception {
        long id = booked(service(500));

        Response response = call(PUT, "/bookings/" + id + "/reschedule", token,
                map("bookingDate", inDays(5).toString(), "bookingTime", "11:00"));

        assertThat(response.status()).as(response.message()).isEqualTo(200);
        assertThat(booking(id).getScheduledAt()).isEqualTo(inDays(5).atTime(11, 0));
        assertThat(booking(id).getBookingDate()).isEqualTo(inDays(5));
    }

    @Test
    void onlyTheVendorConfirmsAndCompletionNeedsPayment() throws Exception {
        var service = service(500);
        long id = booked(service);
        String vendorToken = tokenFor(service.getVendor().getUser());

        assertThat(call(PUT, "/bookings/" + id + "/status", token, map("status", "CONFIRMED")).status())
                .isEqualTo(400);
        assertThat(call(PUT, "/bookings/" + id + "/status", vendorToken, map("status", "CONFIRMED")).status())
                .isEqualTo(200);
        assertThat(call(PUT, "/bookings/" + id + "/status", vendorToken, map("status", "COMPLETED")).status())
                .isEqualTo(400);

        assertThat(payByUpi(id).status()).isEqualTo(200);
        assertThat(call(PUT, "/bookings/" + id + "/status", vendorToken, map("status", "COMPLETED")).status())
                .isEqualTo(200);
        assertThat(booking(id).getStatus()).isEqualTo(Booking.BookingStatus.COMPLETED);
    }

    @Test
    void availabilityMarksBookedSlots() throws Exception {
        var service = service(500);
        booked(service);

        Response response = call(GET,
                "/bookings/services/" + service.getId() + "/availability?date=" + inDays(3), token, null);

        assertThat(response.data()).hasSize(9);
        for (var slot : response.data()) {
            boolean taken = slot.get("startTime").asText().startsWith("10:00");
            assertThat(slot.get("available").asBoolean()).as(slot.toString()).isEqualTo(!taken);
        }
    }
}
