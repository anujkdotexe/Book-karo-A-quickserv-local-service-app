package com.bookkaro.controller;

import com.bookkaro.exception.BadRequestException;
import com.bookkaro.exception.ResourceNotFoundException;
import com.bookkaro.security.CustomUserDetails;
import com.bookkaro.security.JwtUtil;
import com.bookkaro.dto.*;
import com.bookkaro.model.User;
import com.bookkaro.model.UserPreference;
import com.bookkaro.repository.UserRepository;
import com.bookkaro.repository.UserPreferenceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import jakarta.validation.Valid;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
@lombok.extern.slf4j.Slf4j
public class UserController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final UserPreferenceRepository userPreferenceRepository;
    private final ProfilePictureController profilePictures;

    @GetMapping("/profile")
    public ResponseEntity<ApiResponse<UserDto>> getProfile(Authentication authentication) {
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        return ResponseEntity.ok(ApiResponse.success("Profile retrieved successfully", convertToDto(user)));
    }

    @PutMapping("/profile")
    public ResponseEntity<ApiResponse<UserDto>> updateProfile(
            @Valid @RequestBody UserUpdateRequest request,
            Authentication authentication) {
        
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Update user details - handle both fullName and firstName/lastName
        if (request.getFirstName() != null && request.getLastName() != null) {
            user.setFullName(request.getFirstName() + " " + request.getLastName());
        } else if (request.getFullName() != null) {
            user.setFullName(request.getFullName());
        }
        
        if (request.getPhone() != null) {
            user.setPhone(request.getPhone());
        }
        if (request.getAddress() != null) {
            user.setAddress(request.getAddress());
        }
        if (request.getCity() != null) {
            user.setCity(request.getCity());
        }
        if (request.getState() != null) {
            user.setState(request.getState());
        }
        
        if (request.getPostalCode() != null) {
            user.setPostalCode(request.getPostalCode());
        }
        
        if (request.getLatitude() != null) {
            user.setLatitude(request.getLatitude());
        }
        if (request.getLongitude() != null) {
            user.setLongitude(request.getLongitude());
        }

        user = userRepository.save(user);
        
        return ResponseEntity.ok(ApiResponse.success("Profile updated successfully", convertToDto(user)));
    }

    @PutMapping("/change-password")
    @Transactional
    public ResponseEntity<ApiResponse<String>> changePassword(
            @Valid @RequestBody PasswordChangeRequest request,
            Authentication authentication) {
        
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Verify current password
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Current password is incorrect"));
        }
        
        // Check if new password is same as current password
        if (passwordEncoder.matches(request.getNewPassword(), user.getPassword())) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("New password must be different from current password"));
        }

        // Update password with BCrypt encoding
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.saveAndFlush(user);

        // Older tokens are now rejected; hand this session a fresh one
        return ResponseEntity.ok(ApiResponse.success("Password changed successfully",
                jwtUtil.generateToken(new CustomUserDetails(user))));
    }

    @DeleteMapping("/profile")
    public ResponseEntity<ApiResponse<String>> deleteAccount(Authentication authentication) {
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (user.isAdmin()) {
            throw new BadRequestException("Admin accounts cannot be deactivated from the profile page");
        }
        user.setIsActive(false);
        userRepository.save(user);

        return ResponseEntity.ok(ApiResponse.success("Account deactivated successfully", null));
    }

    private UserDto convertToDto(User user) {
        UserDto dto = new UserDto();
        dto.setId(user.getId());
        dto.setEmail(user.getEmail());
        dto.setFullName(user.getFullName());
        
        // Split fullName into firstName and lastName for frontend compatibility
        if (user.getFullName() != null) {
            String[] nameParts = user.getFullName().trim().split("\\s+", 2);
            dto.setFirstName(nameParts[0]);
            dto.setLastName(nameParts.length > 1 ? nameParts[1] : "");
        }
        
        dto.setPhone(user.getPhone());
        dto.setAddress(user.getAddress());
        dto.setProfilePicture(user.getProfilePicture());
        dto.setCity(user.getCity());
        dto.setState(user.getState());
        dto.setPostalCode(user.getPostalCode());
        dto.setLatitude(user.getLatitude());
        dto.setLongitude(user.getLongitude());
        dto.setRole(user.getRole().toString());
        dto.setIsActive(user.getIsActive());
        dto.setCreatedAt(user.getCreatedAt());
        dto.setUpdatedAt(user.getUpdatedAt());
        return dto;
    }
    
    // ==================== USER PREFERENCES ====================
    
    @GetMapping("/preferences")
    public ResponseEntity<ApiResponse<UserPreferenceDto>> getUserPreferences(Authentication authentication) {
        User user = getUserFromAuth(authentication);
        UserPreference pref = userPreferenceRepository.findByUserId(user.getId())
                .orElseGet(() -> createDefaultPreferences(user));
        return ResponseEntity.ok(ApiResponse.success("Preferences retrieved successfully", convertPreferenceToDto(pref)));
    }
    
    @PutMapping("/preferences")
    public ResponseEntity<ApiResponse<UserPreferenceDto>> updatePreferences(
            @Valid @RequestBody UserPreferenceDto request,
            Authentication authentication) {
        User user = getUserFromAuth(authentication);
        
        UserPreference pref = userPreferenceRepository.findByUserId(user.getId())
                .orElseGet(() -> createDefaultPreferences(user));
        
        if (request.getEmailNotifications() != null) pref.setEmailNotifications(request.getEmailNotifications());
        if (request.getSmsNotifications() != null) pref.setSmsNotifications(request.getSmsNotifications());
        if (request.getPushNotifications() != null) pref.setPushNotifications(request.getPushNotifications());
        if (request.getBookingReminders() != null) pref.setBookingReminders(request.getBookingReminders());
        if (request.getPromotionalEmails() != null) pref.setPromotionalEmails(request.getPromotionalEmails());
        
        pref = userPreferenceRepository.save(pref);
        return ResponseEntity.ok(ApiResponse.success("Preferences updated successfully", convertPreferenceToDto(pref)));
    }
    
    @PostMapping("/profile-picture")
    public ResponseEntity<ApiResponse<String>> uploadProfilePicture(
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {
        User user = getUserFromAuth(authentication);
        
        if (file.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Please select a file"));
        }
        
        // Validate file size (max 5MB)
        if (file.getSize() > 5 * 1024 * 1024) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("File size must not exceed 5MB"));
        }
        
        try {
            // Trust the file's own bytes, not the client's content type or filename
            String extension = detectImageExtension(file);
            if (extension == null) {
                return ResponseEntity.badRequest()
                        .body(ApiResponse.error("Only JPEG, PNG, GIF or WebP images are allowed"));
            }

            Path uploadDir = profilePictures.directory();
            Files.createDirectories(uploadDir);

            String filename = "profile_" + user.getId() + "_" + UUID.randomUUID() + extension;
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, uploadDir.resolve(filename), StandardCopyOption.REPLACE_EXISTING);
            }

            user.setProfilePicture("/uploads/profile-pictures/" + filename);
            userRepository.save(user);

            return ResponseEntity.ok(ApiResponse.success("Profile picture uploaded successfully",
                    "/uploads/profile-pictures/" + filename));
        } catch (IOException e) {
            log.error("Failed to store profile picture for user {}", user.getId(), e);
            return ResponseEntity.status(500)
                    .body(ApiResponse.error("Failed to upload file"));
        }
    }

    private String detectImageExtension(MultipartFile file) throws IOException {
        byte[] head;
        try (InputStream in = file.getInputStream()) {
            head = in.readNBytes(12);
        }
        String text = new String(head, StandardCharsets.ISO_8859_1);
        if (text.startsWith("\u00FF\u00D8\u00FF")) return ".jpg";
        if (text.startsWith("\u0089PNG\r\n\u001A\n")) return ".png";
        if (text.startsWith("GIF87a") || text.startsWith("GIF89a")) return ".gif";
        if (text.startsWith("RIFF") && text.startsWith("WEBP", 8)) return ".webp";
        return null;
    }

    // Helper methods
    
    private User getUserFromAuth(Authentication authentication) {
        String email = authentication.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }
    
    private UserPreferenceDto convertPreferenceToDto(UserPreference pref) {
        return UserPreferenceDto.builder()
                .emailNotifications(pref.getEmailNotifications())
                .smsNotifications(pref.getSmsNotifications())
                .pushNotifications(pref.getPushNotifications())
                .bookingReminders(pref.getBookingReminders())
                .promotionalEmails(pref.getPromotionalEmails())
                .build();
    }
    
    private UserPreference createDefaultPreferences(User user) {
        return UserPreference.builder()
                .user(user)
                .emailNotifications(true)
                .smsNotifications(true)
                .pushNotifications(true)
                .bookingReminders(true)
                .promotionalEmails(false)
                .build();
    }
}
