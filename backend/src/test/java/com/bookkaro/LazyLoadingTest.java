package com.bookkaro;

import com.bookkaro.model.*;
import com.bookkaro.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpMethod.*;

/**
 * open-in-view is off, so anything a response needs must be loaded before the transaction ends.
 * With every kind of record seeded, each GET endpoint and each write that returns data must succeed.
 */
class LazyLoadingTest extends IntegrationTest {

    @Autowired @Qualifier("requestMappingHandlerMapping") RequestMappingHandlerMapping mappings;
    @Autowired CategoryRepository categories;
    @Autowired ReviewRepository reviews;
    @Autowired NotificationRepository notifications;
    @Autowired AnnouncementRepository announcements;
    @Autowired FavoriteRepository favorites;
    @Autowired FAQRepository faqs;
    @Autowired BannerRepository banners;
    @Autowired ContactInquiryRepository inquiries;
    @Autowired SystemSettingsRepository settings;
    @Value("${spring.jpa.open-in-view}") boolean openInView;

    String admin;
    String owner;
    Vendor vendor;
    Vendor pending;
    Category parent;
    Category child;
    com.bookkaro.model.Service service;
    com.bookkaro.model.Service pendingService;
    Coupon coupon;
    Announcement announcement;
    Notification notification;
    Review review;
    ContactInquiry inquiry;
    long completed;
    long paid;
    long open;
    long refundId;

    private Category category(String name, Category above) {
        return categories.save(Category.builder().name(name).slug(UUID.randomUUID().toString()).parent(above)
                .createdAt(LocalDateTime.now()).build());
    }

    private com.bookkaro.model.Service listed(Vendor of, int price) {
        var saved = service(of, price);
        saved.setCategory(child);
        saved.setCategoryLegacy(child.getName());
        saved.setLatitude(new BigDecimal("18.52"));
        saved.setLongitude(new BigDecimal("73.85"));
        saved.setAddress("1 Test Road");
        return services.save(saved);
    }

    private Response ok(HttpMethod method, String path, String bearer, Object payload) throws Exception {
        Response response = call(method, path, bearer, payload);
        assertThat(response.status()).as(method + " " + path + ": " + response.body()).isIn(200, 201);
        return response;
    }

    private long bookAt(com.bookkaro.model.Service what, String time) throws Exception {
        return ok(POST, "/bookings", token, map("serviceId", what.getId(), "addressId", address.getId(),
                "bookingDate", inDays(3).toString(), "bookingTime", time)).data().get("id").asLong();
    }

    @BeforeEach
    void seed() throws Exception {
        admin = tokenFor(user(User.UserRole.ADMIN));
        parent = category("Home " + UUID.randomUUID(), null);
        child = category("Cleaning " + UUID.randomUUID(), parent);
        vendor = vendor();
        vendor.setCategory(child);
        vendor = vendors.save(vendor);
        owner = tokenFor(vendor.getUser());
        pending = vendor();
        pending.setCategory(child);
        pending.setApprovalStatus(Vendor.ApprovalStatus.PENDING);
        pending = vendors.save(pending);
        service = listed(vendor, 500);
        pendingService = listed(vendor, 600);
        pendingService.setApprovalStatus(com.bookkaro.model.Service.ApprovalStatus.PENDING);
        pendingService = services.save(pendingService);
        coupon = coupon(Coupon.DiscountType.FIXED, 50);

        completed = ok(POST, "/bookings", token, map("serviceId", service.getId(), "addressId", address.getId(),
                "bookingDate", inDays(3).toString(), "bookingTime", "10:00", "couponCode", coupon.getCode()))
                .data().get("id").asLong();
        payByUpi(completed);
        ok(PUT, "/vendor/bookings/" + completed + "/status", owner, map("status", "COMPLETED"));
        review = reviews.findById(ok(POST, "/reviews", token,
                map("bookingId", completed, "rating", 4, "comment", "Good")).data().get("id").asLong()).orElseThrow();

        paid = bookAt(service, "12:00");
        payByUpi(paid);
        refundId = ok(POST, "/refunds/request", token, map("bookingId", paid, "reason", "Plans have changed"))
                .data().get("id").asLong();
        open = bookAt(service, "14:00");

        ok(POST, "/cart/add", token, map("serviceId", service.getId(), "quantity", 1));
        ok(POST, "/favorites/" + service.getId(), token, null);
        ok(GET, "/users/preferences", token, null);
        ok(PUT, "/users/preferences", token, map("smsNotifications", false));

        announcement = announcements.save(Announcement.builder().title("News").content("Text")
                .announcementType("INFO").audience("ALL").createdAt(LocalDateTime.now()).build());
        notification = notifications.save(Notification.builder().user(customer).type("ANNOUNCEMENT").title("News")
                .message("Text").announcement(announcement).booking(booking(open)).isRead(false).build());
        faqs.save(FAQ.builder().question("Why?").answer("Because").category("General").displayOrder(1).build());
        banners.save(Banner.builder().title("Sale").imageUrl("https://example.test/a.png").position("HOME_TOP").build());
        inquiry = inquiries.save(ContactInquiry.builder().name("A").email("a@example.test").phone("+919000000000").subject("Hello")
                .message("A question").status(ContactInquiry.InquiryStatus.NEW).build());
        if (settings.findBySettingKey("general.platform_name").isEmpty()) {
            settings.save(SystemSettings.builder().settingKey("general.platform_name").settingValue("BOOK-KARO")
                    .settingType("TEXT").category("GENERAL").isPublic(true).build());
        }
    }

    @Test
    void everyGetEndpointSucceeds() throws Exception {
        assertThat(openInView).isFalse();
        Long s = service.getId();
        String day = inDays(3).toString();
        // pattern -> (who calls it, concrete path)
        Map<String, String[]> calls = new LinkedHashMap<>();
        for (String path : new String[]{"/addresses", "/bookings", "/bookings/counts", "/bookings/history", "/cart",
                "/cart/count", "/cart/quote", "/favorites", "/notifications", "/notifications/all",
                "/notifications/recent", "/notifications/unread-count", "/payments", "/payments/history",
                "/refunds/user", "/reviews/user", "/users/preferences", "/users/profile", "/vendor/onboarding"}) {
            calls.put(path, new String[]{token, path});
        }
        for (String path : new String[]{"/admin/analytics/platform", "/admin/audit-logs", "/admin/audit-logs/recent",
                "/admin/bookings", "/admin/bookings/counts", "/admin/categories", "/admin/content/announcements",
                "/admin/content/announcements/active", "/admin/content/banners", "/admin/content/banners/active",
                "/admin/content/faqs", "/admin/content/faqs/active", "/admin/coupons", "/admin/dashboard",
                "/admin/dashboard/stats", "/admin/services", "/admin/services/pending", "/admin/users",
                "/admin/vendors", "/admin/vendors/counts", "/admin/vendors/pending", "/analytics/admin",
                "/contact/admin/contact-inquiries", "/contact/admin/contact-inquiries/stats", "/refunds/admin",
                "/settings"}) {
            calls.put(path, new String[]{admin, path});
        }
        for (String path : new String[]{"/analytics/vendor", "/bookings/vendor", "/vendor/availabilities",
                "/vendor/bookings", "/vendor/bookings/counts", "/vendor/dashboard", "/vendor/dashboard/stats",
                "/vendor/reviews", "/vendor/services"}) {
            calls.put(path, new String[]{owner, path});
        }
        for (String path : new String[]{"/categories", "/categories/top", "/coupons/active", "/coupons/available",
                "/public/content/announcements", "/public/content/banners", "/public/content/faqs",
                "/public/health", "/public/settings", "/services", "/services/categories", "/services/cities",
                "/services/locations", "/services/trending"}) {
            calls.put(path, new String[]{null, path});
        }
        calls.put("/admin/audit-logs/entity/{entityType}/{entityId}",
                new String[]{admin, "/admin/audit-logs/entity/BOOKING/" + completed});
        calls.put("/admin/audit-logs/range",
                new String[]{admin, "/admin/audit-logs/range?from=2000-01-01T00:00:00&to=2100-01-01T00:00:00"});
        calls.put("/admin/audit-logs/user/{userId}", new String[]{admin, "/admin/audit-logs/user/" + customer.getId()});
        calls.put("/admin/content/announcements/audience",
                new String[]{admin, "/admin/content/announcements/audience?audience=USERS"});
        calls.put("/admin/content/faqs/search", new String[]{admin, "/admin/content/faqs/search?q=Why"});
        calls.put("/admin/coupons/{id}", new String[]{admin, "/admin/coupons/" + coupon.getId()});
        calls.put("/admin/users/search", new String[]{admin, "/admin/users/search?q=Test"});
        calls.put("/analytics/vendor/{vendorId}", new String[]{admin, "/analytics/vendor/" + vendor.getId()});
        calls.put("/bookings/{id}", new String[]{token, "/bookings/" + completed});
        calls.put("/bookings/services/{serviceId}/availability",
                new String[]{token, "/bookings/services/" + s + "/availability?date=" + day});
        calls.put("/categories/{id}", new String[]{null, "/categories/" + child.getId()});
        calls.put("/categories/{parentId}/subcategories",
                new String[]{null, "/categories/" + parent.getId() + "/subcategories"});
        calls.put("/categories/slug/{slug}", new String[]{null, "/categories/slug/" + child.getSlug()});
        calls.put("/coupons/{code}", new String[]{null, "/coupons/" + coupon.getCode()});
        calls.put("/favorites/{serviceId}/check", new String[]{token, "/favorites/" + s + "/check"});
        calls.put("/notifications/{id}", new String[]{token, "/notifications/" + notification.getId()});
        calls.put("/payments/booking/{bookingId}", new String[]{token, "/payments/booking/" + completed});
        calls.put("/public/content/faqs/search", new String[]{null, "/public/content/faqs/search?q=Why"});
        calls.put("/refunds/booking/{bookingId}", new String[]{token, "/refunds/booking/" + paid});
        calls.put("/reviews/service/{serviceId}", new String[]{null, "/reviews/service/" + s});
        calls.put("/services/{id}", new String[]{null, "/services/" + s});
        calls.put("/services/{id}/vendor", new String[]{null, "/services/" + s + "/vendor"});
        calls.put("/services/autocomplete", new String[]{null, "/services/autocomplete?q=Clean"});
        calls.put("/services/nearby", new String[]{null, "/services/nearby?latitude=18.52&longitude=73.85"});
        calls.put("/services/search", new String[]{token, "/services/search?keyword=Clean"});
        calls.put("/settings/category/{category}", new String[]{admin, "/settings/category/GENERAL"});
        calls.put("/settings/{key}", new String[]{admin, "/settings/general.platform_name"});

        // Checked separately: the stream never completes, and the picture needs a file
        Set<String> elsewhere = Set.of("/notifications/stream", "/uploads/profile-pictures/{filename:.+}");
        Set<String> mapped = new TreeSet<>();
        mappings.getHandlerMethods().forEach((info, handler) -> {
            if (handler.getBeanType().getPackageName().startsWith("com.bookkaro")
                    && info.getMethodsCondition().getMethods().contains(RequestMethod.GET)) {
                mapped.addAll(info.getPatternValues());
            }
        });
        mapped.removeAll(elsewhere);
        assertThat(calls.keySet()).containsExactlyInAnyOrderElementsOf(mapped);

        List<String> failures = new ArrayList<>();
        for (String[] each : calls.values()) {
            try {
                Response response = call(GET, each[1], each[0], null);
                if (response.status() != 200) {
                    failures.add(each[1] + " -> " + response.status() + " " + response.body());
                }
            } catch (Exception e) {
                failures.add(each[1] + " -> " + e);
            }
        }
        var stream = mvc.perform(MockMvcRequestBuilders.get("/notifications/stream")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)).andReturn().getResponse();
        if (stream.getStatus() != 200) {
            failures.add("/notifications/stream -> " + stream.getStatus());
        }
        assertThat(failures).isEmpty();
    }

    @Test
    void writesThatReturnDataSucceed() throws Exception {
        Long s = service.getId();
        ok(PUT, "/bookings/" + open + "/reschedule", token,
                map("bookingDate", inDays(4).toString(), "bookingTime", "11:00"));
        ok(PUT, "/bookings/" + open + "/status", owner, map("status", "CONFIRMED"));
        ok(PUT, "/bookings/" + open + "/cancel", token, null);
        ok(POST, "/bookings/" + completed + "/repeat", token,
                map("bookingDate", inDays(5).toString(), "bookingTime", "10:00"));

        ok(POST, "/admin/bookings/" + completed + "/revert?status=CONFIRMED", admin,
                map("status", "CONFIRMED", "newStatus", "CONFIRMED", "reason", "Mistake"));
        ok(PATCH, "/admin/bookings/" + completed + "/status?status=COMPLETED", admin, map("status", "COMPLETED"));
        long another = bookAt(service, "16:00");
        ok(POST, "/admin/bookings/" + another + "/cancel", admin, map("reason", "Duplicate"));

        ok(PATCH, "/refunds/" + refundId + "/approve", admin, null);
        long third = bookAt(service, "17:00");
        payByUpi(third);
        long second = ok(POST, "/refunds/request", token, map("bookingId", third, "reason", "Plans have changed"))
                .data().get("id").asLong();
        ok(PATCH, "/refunds/" + second + "/reject?reason=No", admin, null);

        ok(PUT, "/reviews/" + review.getId(), token, map("bookingId", completed, "rating", 5, "comment", "Great"));
        ok(POST, "/reviews/" + review.getId() + "/helpful", token, null);
        ok(POST, "/vendor/reviews/" + review.getId() + "/reply", owner, map("response", "Thank you"));
        ok(DELETE, "/reviews/" + review.getId(), token, null);

        Map<String, Object> offer = map("serviceName", "Deep clean", "description", "All rooms",
                "categoryId", child.getId(), "price", 800, "city", "Pune");
        long created = ok(POST, "/vendor/services", owner, offer).data().get("id").asLong();
        ok(PUT, "/vendor/services/" + created, owner, map("price", 900));
        ok(PUT, "/vendor/services/" + s + "/toggle", owner, null);
        ok(PUT, "/vendor/services/" + s + "/toggle", owner, null);
        ok(PUT, "/admin/services/" + created + "/approve", admin, null);
        ok(PUT, "/admin/services/" + created + "/toggle-featured", admin, null);
        ok(PUT, "/admin/services/" + pendingService.getId() + "/reject", admin, map("reason", "Incomplete"));
        ok(DELETE, "/vendor/services/" + created, owner, null);

        ok(PUT, "/admin/vendors/" + pending.getId() + "/approve", admin, null);
        ok(PUT, "/admin/vendors/" + pending.getId() + "/suspend", admin, map("reason", "Complaints"));
        ok(PUT, "/admin/vendors/" + pending.getId() + "/reactivate", admin, null);
        ok(PUT, "/admin/vendors/" + pending.getId() + "/reject", admin, map("reason", "Documents"));

        String slug = UUID.randomUUID().toString();
        ok(POST, "/admin/categories", admin,
                map("name", "Sub " + slug, "slug", slug, "parent", map("id", parent.getId())));
        ok(PUT, "/admin/categories/" + child.getId(), admin,
                map("name", child.getName(), "slug", child.getSlug(), "parent", map("id", parent.getId())));

        ok(PUT, "/notifications/" + notification.getId() + "/read", token, null);
        ok(PUT, "/notifications/read-all", token, null);
        ok(PUT, "/contact/admin/contact-inquiries/" + inquiry.getId(), admin, map("status", "RESOLVED"));
        ok(PUT, "/admin/users/" + customer.getId() + "/toggle-status", admin, null);
        ok(PUT, "/admin/users/" + customer.getId() + "/toggle-status", admin, null);
        ok(DELETE, "/favorites/" + s, token, null);
        ok(DELETE, "/cart/clear", token, null);
    }
}
