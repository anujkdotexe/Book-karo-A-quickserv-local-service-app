package com.bookkaro.controller;

import com.bookkaro.dto.AddToCartRequest;
import com.bookkaro.dto.ApiResponse;
import com.bookkaro.dto.CartItemDto;
import com.bookkaro.dto.CheckoutRequest;
import com.bookkaro.dto.CheckoutResponse;
import com.bookkaro.exception.ConflictException;
import com.bookkaro.service.CheckoutService;
import com.bookkaro.service.CartService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/cart")
@RequiredArgsConstructor
public class CartController {
    
    private final CartService cartService;
    private final CheckoutService checkoutService;

    /**
     * Price of the cart including service fee and coupon
     * GET /cart/quote?couponCode=SAVE10
     */
    @GetMapping("/quote")
    public ResponseEntity<ApiResponse<CheckoutResponse>> quote(
            @RequestParam(required = false) String couponCode,
            Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("Cart priced",
                checkoutService.quote(authentication.getName(), couponCode)));
    }

    /**
     * Book every cart item and pay for all of them, or nothing
     * POST /cart/checkout
     */
    @PostMapping("/checkout")
    public ResponseEntity<ApiResponse<CheckoutResponse>> checkout(
            @Valid @RequestBody CheckoutRequest request,
            Authentication authentication) {
        try {
            CheckoutResponse response = checkoutService.checkout(request,
                    BookingController.parseBookingTime(request.getBookingTime()), authentication.getName());
            return ResponseEntity.ok(ApiResponse.success("Checkout completed", response));
        } catch (org.springframework.dao.ConcurrencyFailureException e) {
            throw new ConflictException("Checkout collided with another request. Please retry with the same key.");
        }
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<CartItemDto>>> getCartItems(Authentication authentication) {
        String userEmail = authentication.getName();
        List<CartItemDto> items = cartService.getCartItems(userEmail);
        return ResponseEntity.ok(ApiResponse.success("Cart items retrieved", items));
    }

    @PostMapping("/add")
    public ResponseEntity<ApiResponse<CartItemDto>> addToCart(
            @Valid @RequestBody AddToCartRequest request,
            Authentication authentication) {
        String userEmail = authentication.getName();
        CartItemDto item = cartService.addToCart(userEmail, request);
        return ResponseEntity.ok(ApiResponse.success("Item added to cart", item));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CartItemDto>> addToCartSimple(
            @Valid @RequestBody AddToCartRequest request,
            Authentication authentication) {
        String userEmail = authentication.getName();
        CartItemDto item = cartService.addToCart(userEmail, request);
        return ResponseEntity.ok(ApiResponse.success("Item added to cart", item));
    }

    @DeleteMapping("/{cartItemId}")
    public ResponseEntity<ApiResponse<Void>> removeFromCart(
            @PathVariable Long cartItemId,
            Authentication authentication) {
        String userEmail = authentication.getName();
        cartService.removeFromCart(userEmail, cartItemId);
        return ResponseEntity.ok(ApiResponse.success("Item removed from cart", null));
    }

    @DeleteMapping("/clear")
    public ResponseEntity<ApiResponse<Void>> clearCart(Authentication authentication) {
        String userEmail = authentication.getName();
        cartService.clearCart(userEmail);
        return ResponseEntity.ok(ApiResponse.success("Cart cleared", null));
    }

    @GetMapping("/count")
    public ResponseEntity<ApiResponse<Long>> getCartItemCount(Authentication authentication) {
        String userEmail = authentication.getName();
        long count = cartService.getCartItemCount(userEmail);
        return ResponseEntity.ok(ApiResponse.success("Cart item count", count));
    }
}
