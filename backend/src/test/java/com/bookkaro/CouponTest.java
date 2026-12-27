package com.bookkaro;

import com.bookkaro.model.Coupon;
import com.bookkaro.model.User;
import com.bookkaro.service.AppTime;
import com.bookkaro.service.CouponService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpMethod.*;

class CouponTest extends IntegrationTest {

    @Autowired CouponService couponService;

    private CouponService.CouponValidationResult validate(Coupon coupon, int orderValue) {
        return couponService.validateCoupon(coupon.getCode(), BigDecimal.valueOf(orderValue), customer.getId());
    }

    @Test
    void discountIsCappedByTheMaximumAndByTheOrder() {
        Coupon percent = coupon(Coupon.DiscountType.PERCENTAGE, 50);
        percent.setMaxDiscountAmount(BigDecimal.valueOf(100));
        coupons.save(percent);
        assertThat(validate(percent, 1000).getDiscountAmount()).isEqualByComparingTo("100");

        assertThat(validate(coupon(Coupon.DiscountType.FIXED, 800), 500).getDiscountAmount())
                .isEqualByComparingTo("500");
    }

    @Test
    void rejectsExpiredInactiveAndTooSmallOrders() {
        Coupon expired = coupon(Coupon.DiscountType.FIXED, 50);
        expired.setEndsAt(AppTime.now().minusDays(1));
        coupons.save(expired);
        assertThat(validate(expired, 1000).isValid()).isFalse();

        Coupon inactive = coupon(Coupon.DiscountType.FIXED, 50);
        inactive.setIsActive(false);
        coupons.save(inactive);
        assertThat(validate(inactive, 1000).isValid()).isFalse();

        Coupon minimum = coupon(Coupon.DiscountType.FIXED, 50);
        minimum.setMinOrderValue(BigDecimal.valueOf(600));
        coupons.save(minimum);
        assertThat(validate(minimum, 500).isValid()).isFalse();
        assertThat(validate(minimum, 600).isValid()).isTrue();
    }

    @Test
    void perUserLimitAppliesUntilTheBookingIsCancelled() throws Exception {
        Coupon coupon = coupon(Coupon.DiscountType.FIXED, 100);
        coupon.setPerUserLimit(1);
        coupons.save(coupon);
        var service = service(500);

        Response first = book(token, service, address, inDays(3), "10:00", coupon.getCode());
        assertThat(first.status()).as(first.message()).isEqualTo(201);
        // 500 - 100 + 99
        assertThat(first.data().get("priceTotal").decimalValue()).isEqualByComparingTo("499");
        assertThat(book(token, service, address, inDays(4), "10:00", coupon.getCode()).status()).isEqualTo(400);

        call(PUT, "/bookings/" + first.data().get("id") + "/cancel", token, null);

        assertThat(book(token, service, address, inDays(4), "10:00", coupon.getCode()).status()).isEqualTo(201);
    }

    @Test
    void adminCannotCreateAnImpossibleDiscount() throws Exception {
        String admin = tokenFor(user(User.UserRole.ADMIN));
        var coupon = map("code", "TOOMUCH", "discountType", "PERCENTAGE", "discountValue", 150, "isActive", true);

        assertThat(call(POST, "/admin/coupons", admin, coupon).status()).isEqualTo(400);
        assertThat(call(POST, "/admin/coupons", token, coupon).status()).isEqualTo(403);
        assertThat(coupons.findByCode("TOOMUCH")).isEmpty();
    }
}
