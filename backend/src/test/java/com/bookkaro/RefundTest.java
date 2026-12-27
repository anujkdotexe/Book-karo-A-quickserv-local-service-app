package com.bookkaro;

import com.bookkaro.model.Booking;
import com.bookkaro.model.Refund;
import com.bookkaro.model.User;
import com.bookkaro.service.AppTime;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpMethod.*;

class RefundTest extends IntegrationTest {

    private long paidBooking() throws Exception {
        long id = booked(service(1000));
        assertThat(payByUpi(id).status()).isEqualTo(200);
        return id;
    }

    private Response requestRefund(long bookingId) throws Exception {
        return call(POST, "/refunds/request", token,
                map("bookingId", bookingId, "reason", "I can no longer make it"));
    }

    private String admin() {
        return tokenFor(user(User.UserRole.ADMIN));
    }

    private void startsInHours(long id, int hours) {
        Booking booking = booking(id);
        booking.setScheduledAt(AppTime.now().plusHours(hours).plusMinutes(30));
        bookings.save(booking);
    }

    @Test
    void approvalRefundsAndCancelsTheBooking() throws Exception {
        long id = paidBooking();
        Response request = requestRefund(id);
        assertThat(request.status()).as(request.message()).isEqualTo(200);
        assertThat(request.data().get("amount").decimalValue()).isEqualByComparingTo("1099");

        Response approval = call(PATCH, "/refunds/" + request.data().get("id") + "/approve", admin(), null);

        assertThat(approval.status()).as(approval.message()).isEqualTo(200);
        assertThat(booking(id).getStatus()).isEqualTo(Booking.BookingStatus.CANCELLED);
        assertThat(booking(id).getPaymentStatus()).isEqualTo(Booking.PaymentStatus.REFUNDED);
        assertThat(payments.findByBookingId(id).orElseThrow().getPaymentStatus()).isEqualTo("REFUNDED");
    }

    @Test
    void shortNoticeGivesHalfThenNothing() throws Exception {
        long half = paidBooking();
        startsInHours(half, 18);
        assertThat(requestRefund(half).data().get("amount").decimalValue()).isEqualByComparingTo("549.50");

        long none = paidBooking();
        startsInHours(none, 5);
        assertThat(requestRefund(none).status()).isEqualTo(400);
    }

    @Test
    void anUnpaidBookingHasNothingToRefund() throws Exception {
        assertThat(requestRefund(booked(service(500))).status()).isEqualTo(400);
    }

    @Test
    void oneOpenRequestPerBookingButRejectedOnesCanBeRepeated() throws Exception {
        long id = paidBooking();
        long refundId = requestRefund(id).data().get("id").asLong();
        assertThat(requestRefund(id).status()).isEqualTo(409);

        String admin = admin();
        assertThat(call(PATCH, "/refunds/" + refundId + "/reject?reason=no", admin, null).status()).isEqualTo(200);
        assertThat(call(PATCH, "/refunds/" + refundId + "/approve", admin, null).status()).isEqualTo(400);
        assertThat(booking(id).getPaymentStatus()).isEqualTo(Booking.PaymentStatus.PAID);

        assertThat(requestRefund(id).status()).isEqualTo(200);
        assertThat(refunds.findByBookingId(id).orElseThrow().getStatus()).isEqualTo(Refund.RefundStatus.PENDING);
    }

    @Test
    void onlyAdminsDecide() throws Exception {
        long refundId = requestRefund(paidBooking()).data().get("id").asLong();

        assertThat(call(PATCH, "/refunds/" + refundId + "/approve", token, null).status()).isEqualTo(403);
        assertThat(call(GET, "/refunds/admin", token, null).status()).isEqualTo(403);
    }
}
