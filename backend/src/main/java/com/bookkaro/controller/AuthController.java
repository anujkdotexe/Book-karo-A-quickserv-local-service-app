package com.bookkaro.controller;

import com.bookkaro.dto.ApiResponse;
import com.bookkaro.dto.AuthResponse;
import com.bookkaro.dto.ForgotPasswordRequest;
import com.bookkaro.dto.LoginRequest;
import com.bookkaro.dto.RegisterRequest;
import com.bookkaro.dto.ResetPasswordRequest;
import com.bookkaro.service.AuthService;
import com.bookkaro.service.RateLimiterService;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Authentication Controller - Handles user registration and login
 * Every endpoint is rate limited per client address (and per email where it matters)
 */
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    private final RateLimiterService rateLimiter;

    public AuthController(AuthService authService, RateLimiterService rateLimiter) {
        this.authService = authService;
        this.rateLimiter = rateLimiter;
    }

    /**
     * Register a new user
     * POST /auth/register
     */
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletRequest httpRequest) {
        rateLimiter.check("register:" + httpRequest.getRemoteAddr(), 10, Duration.ofHours(1));
        ApiResponse<AuthResponse> response = authService.register(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    /**
     * Login user
     * POST /auth/login
     */
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {
        String ip = httpRequest.getRemoteAddr();
        String email = request.getEmail().trim().toLowerCase();
        rateLimiter.check("login-ip:" + ip, 50, Duration.ofMinutes(15));
        rateLimiter.check("login:" + email + ":" + ip, 10, Duration.ofMinutes(15));
        rateLimiter.check("login-email:" + email, 30, Duration.ofMinutes(15));
        ApiResponse<AuthResponse> response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    /**
     * Forgot password - send reset token
     * POST /auth/forgot-password
     */
    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<String>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request,
                                                              HttpServletRequest httpRequest) {
        rateLimiter.check("forgot-ip:" + httpRequest.getRemoteAddr(), 10, Duration.ofHours(1));
        rateLimiter.check("forgot:" + request.getEmail().trim().toLowerCase(), 3, Duration.ofHours(1));
        ApiResponse<String> response = authService.forgotPassword(request.getEmail());
        return ResponseEntity.ok(response);
    }

    /**
     * Reset password using token
     * POST /auth/reset-password
     */
    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<String>> resetPassword(@Valid @RequestBody ResetPasswordRequest request,
                                                             HttpServletRequest httpRequest) {
        rateLimiter.check("reset:" + httpRequest.getRemoteAddr(), 10, Duration.ofHours(1));
        ApiResponse<String> response = authService.resetPassword(request.getToken(), request.getNewPassword());
        return ResponseEntity.ok(response);
    }
}
