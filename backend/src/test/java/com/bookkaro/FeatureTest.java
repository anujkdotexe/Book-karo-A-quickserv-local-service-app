package com.bookkaro;

import com.bookkaro.model.Category;
import com.bookkaro.model.User;
import com.bookkaro.model.Vendor;
import com.bookkaro.repository.CategoryRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpMethod.*;

class FeatureTest extends IntegrationTest {

    @Autowired PasswordEncoder passwords;
    @Autowired CategoryRepository categories;

    private Response ok(Response response) {
        assertThat(response.status()).as(String.valueOf(response.body())).isIn(200, 201);
        return response;
    }

    @Test
    void loggingInRecordsTheTimeAndCountsAsActive() throws Exception {
        String password = "Aa1!" + UUID.randomUUID();
        customer.setPassword(passwords.encode(password));
        users.save(customer);
        String admin = tokenFor(user(User.UserRole.ADMIN));
        long before = activeUsers(admin);
        assertThat(users.findById(customer.getId()).orElseThrow().getLastLogin()).isNull();

        assertThat(call(POST, "/auth/login", null, map("email", customer.getEmail(), "password", "wrong-" + password))
                .status()).isEqualTo(400);
        assertThat(users.findById(customer.getId()).orElseThrow().getLastLogin()).isNull();

        ok(call(POST, "/auth/login", null, map("email", customer.getEmail(), "password", password)));
        assertThat(users.findById(customer.getId()).orElseThrow().getLastLogin()).isNotNull();
        // The platform analytics are cached, so count with the same query they use
        assertThat(users.countByLastLoginAfter(LocalDateTime.now().minusMinutes(1))).isGreaterThanOrEqualTo(1);
        assertThat(activeUsers(admin)).isGreaterThanOrEqualTo(before);
    }

    private long activeUsers(String admin) throws Exception {
        Response response = ok(call(GET, "/admin/analytics/platform", admin, null));
        return response.data().get("userAnalytics").get("activeUsers").asLong();
    }

    @Test
    void bookingsSayWhetherTheyAreReviewedAndWhatTheVendorEarns() throws Exception {
        Vendor vendor = vendor();
        String owner = tokenFor(vendor.getUser());
        long id = booked(service(vendor, 1000));
        payByUpi(id);

        // The customer does not get the vendor's amount
        Response mine = ok(call(GET, "/bookings/" + id, token, null));
        assertThat(mine.data().get("reviewed").asBoolean()).isFalse();
        assertThat(mine.data().has("vendorAmount")).isFalse();
        for (String path : new String[]{"/bookings/" + id, "/bookings/vendor", "/vendor/bookings"}) {
            Response response = ok(call(GET, path, owner, null));
            var booking = response.data().isArray() ? response.data().get(0)
                    : response.data().has("content") ? response.data().get("content").get(0) : response.data();
            assertThat(booking.get("vendorAmount").decimalValue()).as(path).isEqualByComparingTo("1000");
            assertThat(booking.get("priceTotal").decimalValue()).as(path).isEqualByComparingTo("1099");
        }

        Response done = ok(call(PUT, "/vendor/bookings/" + id + "/status", owner, map("status", "COMPLETED")));
        assertThat(done.data().get("vendorAmount").decimalValue()).isEqualByComparingTo("1000");
        ok(call(POST, "/reviews", token, map("bookingId", id, "rating", 5, "comment", "Good")));

        assertThat(ok(call(GET, "/bookings/" + id, token, null)).data().get("reviewed").asBoolean()).isTrue();
        assertThat(ok(call(GET, "/bookings", token, null)).data().get("content").get(0)
                .get("reviewed").asBoolean()).isTrue();
        var dashboard = ok(call(GET, "/vendor/dashboard", owner, null)).data();
        assertThat(dashboard.get("totalRevenue").decimalValue()).isEqualByComparingTo("1000");
        assertThat(dashboard.get("recentBookings").get(0).get("vendorAmount").decimalValue())
                .isEqualByComparingTo("1000");
    }

    @Test
    void bannersKeepPositionAndLinkTargetApart() throws Exception {
        String admin = tokenFor(user(User.UserRole.ADMIN));
        Map<String, Object> banner = map("title", "Sale", "imageUrl", "https://example.test/a.png",
                "position", "HOME_SIDE", "target", "_blank");

        var created = ok(call(POST, "/admin/content/banners", admin, banner)).data();
        assertThat(created.get("position").asText()).isEqualTo("HOME_SIDE");
        assertThat(created.get("target").asText()).isEqualTo("_blank");

        var shown = ok(call(GET, "/public/content/banners?position=HOME_SIDE", null, null)).data();
        assertThat(shown).hasSize(1);
        assertThat(shown.get(0).get("target").asText()).isEqualTo("_blank");

        banner.put("target", "HOME_TOP");
        assertThat(call(POST, "/admin/content/banners", admin, banner).status()).isEqualTo(400);
    }

    @Test
    void anUploadedProfilePictureIsServedPublicly() throws Exception {
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1a, '\n', 0, 0, 0, 0, 1, 2, 3};
        var upload = mvc.perform(MockMvcRequestBuilders.multipart("/users/profile-picture")
                        .file(new MockMultipartFile("file", "../me.exe", "text/plain", png))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andReturn().getResponse();
        assertThat(upload.getStatus()).isEqualTo(200);
        String path = json.readTree(upload.getContentAsString()).get("data").asText();
        assertThat(path).startsWith("/uploads/profile-pictures/").endsWith(".png");
        assertThat(ok(call(GET, "/users/profile", token, null)).data().get("profilePicture").asText()).isEqualTo(path);

        var picture = mvc.perform(MockMvcRequestBuilders.get(path)).andReturn().getResponse();
        assertThat(picture.getStatus()).isEqualTo(200);
        assertThat(picture.getContentType()).isEqualTo("image/png");
        assertThat(picture.getContentAsByteArray()).isEqualTo(png);

        for (String name : new String[]{"..%2F..%2Fpom.xml", "..%5C..%5Cpom.xml", "%2e%2e", "pom.xml",
                "profile_1_00000000-0000-0000-0000-000000000000.png"}) {
            int status = mvc.perform(MockMvcRequestBuilders.get(java.net.URI.create("/uploads/profile-pictures/" + name)))
                    .andReturn().getResponse().getStatus();
            assertThat(status).as(name).isIn(400, 404);
        }
    }

    @Test
    void aUserBecomesAVendorOnlyWhenApproved() throws Exception {
        Category category = categories.save(Category.builder().name("Repairs " + UUID.randomUUID())
                .slug(UUID.randomUUID().toString()).createdAt(LocalDateTime.now()).build());
        Map<String, Object> application = map("businessName", "Fix It", "contactPerson", "Asha",
                "phone", "+919812345678", "city", "Pune", "state", "MH", "address", "2 Test Road",
                "postalCode", "411001", "categoryId", category.getId(), "description", "Repairs",
                "yearsOfExperience", 4);
        String admin = tokenFor(user(User.UserRole.ADMIN));

        assertThat(call(GET, "/vendor/onboarding", null, null).status()).isIn(401, 403);
        assertThat(ok(call(GET, "/vendor/onboarding", token, null)).data().get("status").asText()).isEqualTo("NONE");
        assertThat(call(POST, "/vendor/onboarding", token, map("businessName", "Fix It")).status()).isEqualTo(400);

        Response applied = call(POST, "/vendor/onboarding", token, application);
        assertThat(applied.status()).as(applied.message()).isEqualTo(201);
        assertThat(applied.data().get("status").asText()).isEqualTo("PENDING");
        assertThat(call(POST, "/vendor/onboarding", token, application).status()).isEqualTo(409);
        assertThat(call(GET, "/vendor/services", token, null).status()).isEqualTo(403);
        long id = vendors.findByUserId(customer.getId()).orElseThrow().getId();

        ok(call(PUT, "/admin/vendors/" + id + "/reject", admin, map("reason", "Missing documents")));
        var rejected = ok(call(GET, "/vendor/onboarding", token, null)).data();
        assertThat(rejected.get("status").asText()).isEqualTo("REJECTED");
        assertThat(rejected.get("reason").asText()).isEqualTo("Missing documents");

        assertThat(call(POST, "/vendor/onboarding", token, application).status()).isEqualTo(201);
        ok(call(PUT, "/admin/vendors/" + id + "/approve", admin, null));
        assertThat(ok(call(GET, "/vendor/onboarding", token, null)).data().get("status").asText())
                .isEqualTo("APPROVED");
        assertThat(call(GET, "/vendor/services", token, null).status()).isEqualTo(200);
        assertThat(ok(call(GET, "/users/profile", token, null)).data().get("role").asText()).isEqualTo("VENDOR");

        // Rejected after approval: applying again takes the access away until the next approval
        ok(call(PUT, "/admin/vendors/" + id + "/reject", admin, map("reason", "Complaints")));
        assertThat(call(POST, "/vendor/onboarding", token, application).status()).isEqualTo(201);
        assertThat(call(GET, "/vendor/services", token, null).status()).isEqualTo(403);
    }
}
