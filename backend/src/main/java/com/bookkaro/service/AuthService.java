package com.bookkaro.service;

import com.bookkaro.dto.RegisterRequest;
import com.bookkaro.dto.AuthResponse;
import com.bookkaro.dto.ApiResponse;
import com.bookkaro.dto.LoginRequest;
import com.bookkaro.exception.BadRequestException;
import com.bookkaro.exception.ConflictException;
import com.bookkaro.model.User;
import com.bookkaro.repository.UserRepository;
import com.bookkaro.security.JwtUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.InternalAuthenticationServiceException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private static final Logger logger = LoggerFactory.getLogger(AuthService.class);
    private final UserRepository userRepository;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;
    private final AuditLogService auditLogService;
    private final PasswordEncoder passwordEncoder;

    public AuthService(UserRepository userRepository,
                      JwtUtil jwtUtil, AuthenticationManager authenticationManager,
                      AuditLogService auditLogService,
                      PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.jwtUtil = jwtUtil;
        this.authenticationManager = authenticationManager;
        this.auditLogService = auditLogService;
        this.passwordEncoder = passwordEncoder;
    }

    public ApiResponse<AuthResponse> register(RegisterRequest request) {
        // Check if email already exists
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ConflictException("This email is already registered. Please login or use a different email.");
        }
        
        // Check if phone number already exists
        if (userRepository.existsByPhone(request.getPhone())) {
            throw new ConflictException("This phone number is already registered. Please use a different number.");
        }

        User user = new User();
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        
        // Handle names properly
        String firstName = request.getFirstName() != null ? request.getFirstName().trim() : "";
        String lastName = request.getLastName() != null ? request.getLastName().trim() : "";
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setFullName((firstName + " " + lastName).trim());
        user.setPhone(request.getPhone());
        
        // Handle optional address fields with null-safe trimming
        user.setAddress(request.getAddress() != null ? request.getAddress().trim() : "");
        user.setCity(request.getCity() != null ? request.getCity().trim() : "");
        user.setState(request.getState() != null ? request.getState().trim() : "");
        user.setPostalCode(request.getPostalCode() != null ? request.getPostalCode().trim() : "");
        user.addRole(User.UserRole.USER); // Set default USER role
        user.setIsActive(true);

        User savedUser = userRepository.save(user);
        
        // Audit log for registration
        java.util.Map<String, Object> auditData = new java.util.HashMap<>();
        auditData.put("email", savedUser.getEmail());
        auditData.put("fullName", savedUser.getFullName());
        auditData.put("role", savedUser.getRole().name());
        auditData.put("city", savedUser.getCity());
        auditLogService.log("USER", savedUser.getId(), "CREATE", savedUser.getId(), auditData);

        AuthResponse authResponse = new AuthResponse();
        authResponse.setToken(jwtUtil.generateToken(org.springframework.security.core.userdetails.User
                .withUsername(savedUser.getEmail())
                .password(savedUser.getPassword())
                .authorities("ROLE_" + savedUser.getRole().name())
                .build()));
        authResponse.setId(savedUser.getId());
        authResponse.setEmail(savedUser.getEmail());
        authResponse.setFirstName(savedUser.getFirstName());
        authResponse.setLastName(savedUser.getLastName());
        authResponse.setRole(savedUser.getRole().name());
        authResponse.setRoles(savedUser.getRoles().stream()
                .map(Enum::name)
                .collect(java.util.stream.Collectors.toSet()));

        return ApiResponse.success("Registration successful", authResponse);
    }

    public ApiResponse<AuthResponse> login(LoginRequest request) {
        try {
            logger.info("Login attempt for email: {}", request.getEmail());

            // Try to authenticate
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
            );

            UserDetails userDetails = (UserDetails) authentication.getPrincipal();
            String token = jwtUtil.generateToken(userDetails);

            // User MUST exist in database - no hardcoded fallback
            User user = userRepository.findByEmail(request.getEmail())
                    .orElseThrow(() -> new RuntimeException("User authenticated but not found in database. Please contact support."));

            user.setLastLogin(java.time.LocalDateTime.now());
            user = userRepository.save(user);

            AuthResponse authResponse = new AuthResponse();
            authResponse.setToken(token);
            authResponse.setId(user.getId());
            authResponse.setEmail(user.getEmail());
            authResponse.setFirstName(user.getFirstName());
            authResponse.setLastName(user.getLastName());
            authResponse.setRole(user.getRole().name()); // Primary role
            // Add all roles for multi-role support
            authResponse.setRoles(user.getRoles().stream()
                    .map(Enum::name)
                    .collect(java.util.stream.Collectors.toSet()));
            
            // Audit log for successful login
            java.util.Map<String, Object> auditData = new java.util.HashMap<>();
            auditData.put("email", user.getEmail());
            auditData.put("role", user.getRole().name());
            auditLogService.log("USER", user.getId(), "LOGIN", user.getId(), auditData);

            logger.info("Login successful for: {}", request.getEmail());
            return ApiResponse.success("Login successful", authResponse);
        } catch (InternalAuthenticationServiceException e) {
            throw e; // e.g. database unavailable: not a credentials problem
        } catch (AuthenticationException e) {
            // One message for unknown email, wrong password and disabled account
            logger.warn("Failed login attempt");
            throw new BadRequestException("Invalid email or password");
        }
    }

    /**
     * Start a password reset. Only a hash of the token is stored, and the token is never
     * returned to the caller: it may only reach the account owner by email.
     * Email delivery is not configured yet, so self-service reset cannot be completed.
     */
    public ApiResponse<String> forgotPassword(String email) {
        userRepository.findByEmail(email).ifPresent(user -> {
            String resetToken = java.util.UUID.randomUUID().toString();
            user.setResetToken(hashToken(resetToken));
            user.setResetTokenExpiry(java.time.LocalDateTime.now().plusHours(24)); // 24 hour expiry
            userRepository.save(user);
            // TODO: email resetToken to user.getEmail() as a /reset-password?token=... link
            logger.info("Password reset requested for user id {}", user.getId());
        });

        // Same answer whether or not the account exists
        return ApiResponse.success("Password reset by email is not available yet. Please contact support.", null);
    }

    private static String hashToken(String token) {
        try {
            byte[] digest = java.security.MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(digest);
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }

    /**
     * Reset password using token
     */
    public ApiResponse<String> resetPassword(String token, String newPassword) {
        User user = userRepository.findByResetToken(hashToken(token))
                .orElseThrow(() -> new BadRequestException("Invalid or expired reset token. Please request a new one"));

        // Check if token expired
        if (user.getResetTokenExpiry().isBefore(java.time.LocalDateTime.now())) {
            throw new BadRequestException("Reset token has expired. Please request a new one");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        userRepository.save(user);

        logger.info("Password reset successful for: {}", user.getEmail());
        return ApiResponse.success("Password reset successful. You can now login with your new password", null);
    }
}
