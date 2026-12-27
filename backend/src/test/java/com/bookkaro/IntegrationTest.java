package com.bookkaro;

import com.bookkaro.model.*;
import com.bookkaro.repository.*;
import com.bookkaro.security.CustomUserDetailsService;
import com.bookkaro.security.JwtUtil;
import com.bookkaro.service.AppTime;
import com.bookkaro.service.MockPaymentGateway;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

/**
 * Full application over H2, called through HTTP with real tokens. Each test creates its own
 * users, vendor and services, so tests do not depend on each other. MockMvc paths do not
 * include the /api/v1 context path.
 */
@SpringBootTest
@AutoConfigureMockMvc
// Not named application-*.properties: those are ignored by git
@TestPropertySource(locations = "classpath:test.properties")
abstract class IntegrationTest {

    private static final AtomicInteger PHONES = new AtomicInteger();

    @DynamicPropertySource
    static void secrets(DynamicPropertyRegistry registry) {
        String jwt = UUID.randomUUID().toString() + UUID.randomUUID();
        String database = UUID.randomUUID().toString();
        registry.add("jwt.secret", () -> jwt);
        registry.add("spring.datasource.password", () -> database);
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JwtUtil jwtUtil;
    @Autowired CustomUserDetailsService userDetails;
    @Autowired UserRepository users;
    @Autowired VendorRepository vendors;
    @Autowired ServiceRepository services;
    @Autowired AddressRepository addresses;
    @Autowired VendorAvailabilityRepository availabilities;
    @Autowired BookingRepository bookings;
    @Autowired PaymentRepository payments;
    @Autowired RefundRepository refunds;
    @Autowired CouponRepository coupons;
    @Autowired CouponUsageRepository couponUsages;
    @Autowired CartItemRepository cartItems;

    // The real gateway declines one payment in ten at random
    @MockitoBean MockPaymentGateway gateway;

    User customer;
    Address address;
    String token;

    @BeforeEach
    void createCustomer() {
        gatewayAnswers(true);
        customer = user(User.UserRole.USER);
        address = addressFor(customer);
        token = tokenFor(customer);
    }

    void gatewayAnswers(boolean success) {
        when(gateway.processPayment(any(), any())).thenAnswer(call -> Map.of(
                "success", success,
                "transactionId", "TEST-" + UUID.randomUUID(),
                "message", success ? "Payment processed" : "Card declined"));
    }

    User user(User.UserRole role) {
        User user = new User();
        user.setEmail(UUID.randomUUID() + "@example.test");
        user.setPassword("not-used-by-these-tests");
        user.setFirstName("Test");
        user.setLastName("User");
        user.setFullName("Test User");
        user.setPhone("+919" + String.format("%09d", PHONES.incrementAndGet()));
        user.setRole(role);
        user.setIsActive(true);
        return users.save(user);
    }

    String tokenFor(User user) {
        return jwtUtil.generateToken(userDetails.loadUserByUsername(user.getEmail()));
    }

    Address addressFor(User user) {
        return addresses.save(Address.builder().user(user).addressType(Address.AddressType.HOME)
                .addressLine1("1 Test Road").city("Pune").state("MH").postalCode("411001").build());
    }

    /** An approved vendor open 09:00 to 18:00 every day */
    Vendor vendor() {
        User owner = user(User.UserRole.VENDOR);
        Vendor vendor = vendors.save(Vendor.builder().user(owner).businessName("Vendor " + owner.getId())
                .phone(owner.getPhone()).city("Pune").approvalStatus(Vendor.ApprovalStatus.APPROVED).build());
        for (short day = 0; day < 7; day++) {
            availabilities.save(VendorAvailability.builder().vendor(vendor).dayOfWeek(day)
                    .startTime(LocalTime.of(9, 0)).endTime(LocalTime.of(18, 0)).build());
        }
        return vendor;
    }

    com.bookkaro.model.Service service(Vendor vendor, int price) {
        return services.save(com.bookkaro.model.Service.builder().vendor(vendor).serviceName("Cleaning " + price)
                .description("A test service").price(BigDecimal.valueOf(price)).city("Pune")
                .approvalStatus(com.bookkaro.model.Service.ApprovalStatus.APPROVED).build());
    }

    com.bookkaro.model.Service service(int price) {
        return service(vendor(), price);
    }

    Coupon coupon(Coupon.DiscountType type, int value) {
        return coupons.save(Coupon.builder().code("C" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .discountType(type).discountValue(BigDecimal.valueOf(value)).build());
    }

    static LocalDate inDays(int days) {
        return AppTime.today().plusDays(days);
    }

    static Map<String, Object> map(Object... pairs) {
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            map.put((String) pairs[i], pairs[i + 1]);
        }
        return map;
    }

    record Response(int status, JsonNode body) {
        JsonNode data() {
            return body.get("data");
        }

        String message() {
            return body.path("message").asText();
        }
    }

    Response call(HttpMethod method, String path, String bearer, Object payload) throws Exception {
        MockHttpServletRequestBuilder builder = request(method, java.net.URI.create(path));
        if (bearer != null) {
            builder.header(HttpHeaders.AUTHORIZATION, "Bearer " + bearer);
        }
        if (payload != null) {
            builder.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(payload));
        }
        var result = mvc.perform(builder).andReturn().getResponse();
        String text = result.getContentAsString();
        return new Response(result.getStatus(), text.isBlank() ? json.createObjectNode() : json.readTree(text));
    }

    Response book(String bearer, com.bookkaro.model.Service service, Address where, LocalDate date,
                  String time, String couponCode) throws Exception {
        return call(HttpMethod.POST, "/bookings", bearer, map("serviceId", service.getId(),
                "addressId", where.getId(), "bookingDate", date.toString(), "bookingTime", time,
                "couponCode", couponCode));
    }

    /** Book at 10:00 three days ahead and return the booking id */
    long booked(com.bookkaro.model.Service service) throws Exception {
        Response response = book(token, service, address, inDays(3), "10:00", null);
        org.assertj.core.api.Assertions.assertThat(response.status()).as(response.message()).isEqualTo(201);
        return response.data().get("id").asLong();
    }

    Response payByUpi(long bookingId) throws Exception {
        return call(HttpMethod.POST, "/payments", token, map("bookingId", bookingId,
                "amount", bookings.findById(bookingId).orElseThrow().getPriceTotal(),
                "method", "UPI", "upiId", "success@upi"));
    }

    Booking booking(long id) {
        return bookings.findById(id).orElseThrow();
    }
}
