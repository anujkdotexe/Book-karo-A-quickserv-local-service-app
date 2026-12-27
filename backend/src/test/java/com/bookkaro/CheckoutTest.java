package com.bookkaro;

import com.bookkaro.model.Booking;
import com.bookkaro.model.Coupon;
import com.bookkaro.model.Vendor;
import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpMethod.*;

class CheckoutTest extends IntegrationTest {

    private void addToCart(com.bookkaro.model.Service service) throws Exception {
        Response response = call(POST, "/cart/add", token, map("serviceId", service.getId(), "quantity", 1));
        assertThat(response.status()).as(response.message()).isEqualTo(200);
    }

    private Map<String, Object> order(Object... extra) {
        Map<String, Object> order = map("idempotencyKey", UUID.randomUUID().toString(),
                "addressId", address.getId(), "bookingDate", inDays(3).toString(), "bookingTime", "10:00",
                "method", "UPI", "upiId", "success@upi");
        order.putAll(map(extra));
        return order;
    }

    private long myBookings() {
        return bookings.findAll().stream().filter(b -> b.getUser().getId().equals(customer.getId())).count();
    }

    @Test
    void chargesWhatTheQuoteShowsAndEmptiesTheCart() throws Exception {
        addToCart(service(1000));
        addToCart(service(500));
        Coupon coupon = coupon(Coupon.DiscountType.PERCENTAGE, 10);

        Response quote = call(GET, "/cart/quote?couponCode=" + coupon.getCode(), token, null);
        // 1500 - 10% + 2 x 99
        assertThat(quote.data().get("totalAmount").decimalValue()).isEqualByComparingTo("1548");

        Response checkout = call(POST, "/cart/checkout", token,
                order("couponCode", coupon.getCode(), "expectedAmount", quote.data().get("totalAmount")));

        assertThat(checkout.status()).as(checkout.message()).isEqualTo(200);
        assertThat(checkout.data().get("totalAmount").decimalValue()).isEqualByComparingTo("1548");
        assertThat(checkout.data().get("bookings")).hasSize(2);
        assertThat(checkout.data().get("payments")).hasSize(2);
        assertThat(cartItems.countByUserId(customer.getId())).isZero();
        for (var node : checkout.data().get("bookings")) {
            Booking booking = booking(node.get("id").asLong());
            assertThat(booking.getPaymentStatus()).isEqualTo(Booking.PaymentStatus.PAID);
            assertThat(booking.getStatus()).isEqualTo(Booking.BookingStatus.CONFIRMED);
        }
    }

    @Test
    void repeatingTheSameRequestDoesNotBookOrChargeAgain() throws Exception {
        addToCart(service(500));
        Map<String, Object> order = order();

        assertThat(call(POST, "/cart/checkout", token, order).status()).isEqualTo(200);
        Response again = call(POST, "/cart/checkout", token, order);

        assertThat(again.status()).isEqualTo(200);
        assertThat(again.data().get("replayed").asBoolean()).isTrue();
        assertThat(myBookings()).isEqualTo(1);
    }

    @Test
    void refusesAChangedTotal() throws Exception {
        addToCart(service(500));

        Response response = call(POST, "/cart/checkout", token, order("expectedAmount", 1));

        assertThat(response.status()).isEqualTo(409);
        assertThat(myBookings()).isZero();
        assertThat(cartItems.countByUserId(customer.getId())).isEqualTo(1);
    }

    @Test
    void aDeclinedPaymentStoresNothing() throws Exception {
        addToCart(service(500));
        gatewayAnswers(false);

        Response response = call(POST, "/cart/checkout", token, order());

        assertThat(response.status()).isEqualTo(400);
        assertThat(response.message()).contains("Payment failed");
        assertThat(myBookings()).isZero();
        assertThat(cartItems.countByUserId(customer.getId())).isEqualTo(1);
    }

    @Test
    void oneBadItemCancelsTheWholeOrder() throws Exception {
        Vendor vendor = vendor();
        addToCart(service(vendor, 500));
        addToCart(service(vendor, 700));

        Response response = call(POST, "/cart/checkout", token, order());

        assertThat(response.status()).isEqualTo(400);
        assertThat(myBookings()).isZero();
        assertThat(cartItems.countByUserId(customer.getId())).isEqualTo(2);
    }

    @Test
    void cashOnDeliveryStaysUnpaid() throws Exception {
        addToCart(service(500));

        Response response = call(POST, "/cart/checkout", token, order("method", "CASH_ON_DELIVERY"));

        assertThat(response.status()).as(response.message()).isEqualTo(200);
        Booking booking = booking(response.data().get("bookings").get(0).get("id").asLong());
        assertThat(booking.getPaymentStatus()).isEqualTo(Booking.PaymentStatus.UNPAID);
        assertThat(payments.findByBookingId(booking.getId()).orElseThrow().getPaymentStatus()).isEqualTo("PENDING");
    }

    @Test
    void anEmptyCartIsRejected() throws Exception {
        assertThat(call(POST, "/cart/checkout", token, order()).status()).isEqualTo(400);
    }
}
