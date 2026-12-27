package com.bookkaro;

import com.bookkaro.model.User;
import com.bookkaro.model.Vendor;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpMethod.*;

class AnalyticsFiguresTest extends IntegrationTest {

    @Test
    void vendorFiguresDivideByCompletedBookingsAndPlatformKeepsOnlyTheFee() throws Exception {
        Vendor vendor = vendor();
        String owner = tokenFor(vendor.getUser());
        long done = booked(service(vendor, 1000));
        payByUpi(done);
        assertThat(call(PUT, "/vendor/bookings/" + done + "/status", owner, map("status", "COMPLETED")).status())
                .isEqualTo(200);
        assertThat(book(token, service(vendor, 500), address, inDays(3), "14:00", null).status()).isEqualTo(201);

        var mine = call(GET, "/analytics/vendor?days=7", owner, null);
        assertThat(mine.status()).as(mine.message()).isEqualTo(200);
        assertThat(mine.data().get("totalBookings").asLong()).isEqualTo(2);
        assertThat(mine.data().get("completedBookings").asLong()).isEqualTo(1);
        assertThat(mine.data().get("averageOrderValue").decimalValue()).isEqualByComparingTo("1000");

        var platform = call(GET, "/admin/analytics/platform", tokenFor(user(User.UserRole.ADMIN)), null);
        assertThat(platform.status()).as(platform.message()).isEqualTo(200);
        var revenue = platform.data().get("revenueAnalytics");
        assertThat(revenue.get("platformCommission").decimalValue()
                .add(revenue.get("vendorPayout").decimalValue()))
                .isEqualByComparingTo(revenue.get("totalRevenue").decimalValue());
        assertThat(platform.data().get("bookingAnalytics").get("statusBreakdown").has("noShow")).isTrue();
    }
}
