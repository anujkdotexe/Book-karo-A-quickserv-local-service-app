package com.bookkaro;

import com.bookkaro.model.Announcement;
import com.bookkaro.model.Notification;
import com.bookkaro.model.User;
import com.bookkaro.model.Vendor;
import com.bookkaro.repository.AnnouncementRepository;
import com.bookkaro.repository.NotificationRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpMethod.*;

class AuthorizationTest extends IntegrationTest {

    @Autowired AnnouncementRepository announcements;
    @Autowired NotificationRepository notifications;

    @Test
    void anonymousCallersOnlyReachPublicEndpoints() throws Exception {
        assertThat(call(GET, "/services", null, null).status()).isEqualTo(200);
        for (String path : new String[]{"/bookings", "/cart", "/users/profile", "/admin/users", "/vendor/services"}) {
            assertThat(call(GET, path, null, null).status()).as(path).isIn(401, 403);
        }
        assertThat(call(GET, "/bookings", "not-a-token", null).status()).isIn(401, 403);
    }

    @Test
    void rolesAreEnforced() throws Exception {
        String vendor = tokenFor(vendor().getUser());
        String admin = tokenFor(user(User.UserRole.ADMIN));

        for (String path : new String[]{"/admin/users", "/admin/bookings", "/analytics/admin", "/settings"}) {
            assertThat(call(GET, path, token, null).status()).as("customer " + path).isEqualTo(403);
            assertThat(call(GET, path, vendor, null).status()).as("vendor " + path).isEqualTo(403);
            assertThat(call(GET, path, admin, null).status()).as("admin " + path).isEqualTo(200);
        }
        assertThat(call(GET, "/vendor/services", token, null).status()).isEqualTo(403);
        assertThat(call(GET, "/vendor/services", vendor, null).status()).isEqualTo(200);
    }

    @Test
    void customersCannotTouchEachOthersData() throws Exception {
        var service = service(500);
        long id = booked(service);
        call(POST, "/cart/add", token, map("serviceId", service.getId(), "quantity", 1));
        long cartItem = cartItems.findWithDetailsByUserId(customer.getId()).get(0).getId();
        String other = tokenFor(user(User.UserRole.USER));

        assertThat(call(GET, "/bookings/" + id, other, null).status()).isEqualTo(403);
        assertThat(call(PUT, "/bookings/" + id + "/cancel", other, null).status()).isEqualTo(403);
        assertThat(call(GET, "/payments/booking/" + id, other, null).status()).isIn(403, 404);
        assertThat(call(POST, "/refunds/request", other,
                map("bookingId", id, "reason", "Not my booking at all")).status()).isEqualTo(403);
        assertThat(call(DELETE, "/cart/" + cartItem, other, null).status()).isEqualTo(403);
        assertThat(cartItems.findById(cartItem)).isPresent();
    }

    @Test
    void vendorsCannotTouchEachOthersServices() throws Exception {
        var service = service(500);
        long id = booked(service);
        Vendor other = vendor();
        String otherToken = tokenFor(other.getUser());

        assertThat(call(DELETE, "/vendor/services/" + service.getId(), otherToken, null).status()).isEqualTo(403);
        assertThat(call(PUT, "/vendor/bookings/" + id + "/status", otherToken, map("status", "CONFIRMED")).status())
                .isEqualTo(403);
    }

    @Test
    void aDeactivatedAccountLosesAccess() throws Exception {
        assertThat(call(GET, "/bookings", token, null).status()).isEqualTo(200);

        customer.setIsActive(false);
        users.save(customer);

        assertThat(call(GET, "/bookings", token, null).status()).isEqualTo(401);
    }

    @Test
    void userResponsesDoNotExposeSecrets() throws Exception {
        String admin = tokenFor(user(User.UserRole.ADMIN));

        String body = call(GET, "/admin/users?size=100", admin, null).body().toString();

        assertThat(body).doesNotContain("password", "resetToken", "not-used-by-these-tests");
    }

    @Test
    void deletingAnAnnouncementKeepsDeliveredNotifications() throws Exception {
        String admin = tokenFor(user(User.UserRole.ADMIN));
        Announcement announcement = announcements.save(Announcement.builder().title("Notice").content("Body").build());
        Notification delivered = notifications.save(Notification.builder().user(customer).title("Notice")
                .message("Body").type("ANNOUNCEMENT").announcement(announcement).build());

        Response response = call(DELETE, "/admin/content/announcements/" + announcement.getId(), admin, null);

        assertThat(response.status()).as(response.message()).isEqualTo(200);
        assertThat(announcements.findById(announcement.getId())).isEmpty();
        assertThat(notifications.findById(delivered.getId())).isPresent();
    }
}
