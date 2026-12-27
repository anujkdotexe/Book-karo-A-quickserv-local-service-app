package com.bookkaro.controller;

import com.bookkaro.dto.ApiResponse;
import com.bookkaro.dto.ContactInquiryRequest;
import com.bookkaro.model.ContactInquiry;
import com.bookkaro.repository.ContactInquiryRepository;
import com.bookkaro.repository.UserRepository;
import com.bookkaro.service.NotificationService;
import com.bookkaro.service.AuditLogService;
import com.bookkaro.service.RateLimiterService;
import com.bookkaro.exception.ResourceNotFoundException;
import java.time.Duration;
import com.bookkaro.model.User;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/contact")
@RequiredArgsConstructor
@Slf4j
public class ContactController {

    private final ContactInquiryRepository contactInquiryRepository;
    private final NotificationService notificationService;
    private final UserRepository userRepository;
    private final RateLimiterService rateLimiter;
    private final AuditLogService auditLogService;

    /**
     * Public endpoint - Submit contact inquiry
     */
    @PostMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> submitContactInquiry(
            @Valid @RequestBody ContactInquiryRequest request,
            HttpServletRequest httpRequest) {
        
        String ipAddress = httpRequest.getRemoteAddr();
        rateLimiter.check("contact:" + ipAddress, 5, Duration.ofHours(1));

        ContactInquiry inquiry = ContactInquiry.builder()
                .name(request.getName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .subject(request.getSubject())
                .message(request.getMessage())
                .status(ContactInquiry.InquiryStatus.NEW)
                .ipAddress(ipAddress)
                .build();

        ContactInquiry savedInquiry = contactInquiryRepository.save(inquiry);

        log.info("Contact inquiry saved with ID: {}", savedInquiry.getId());

        // Notify all admins
        userRepository.findByRole(User.UserRole.ADMIN).forEach(admin ->
                notificationService.createNotification(
                        admin.getId(),
                        "CONTACT_INQUIRY",
                        "New Contact Inquiry",
                        "Received new inquiry from " + request.getName() + " regarding: " + request.getSubject(),
                        null,
                        null));

        Map<String, Object> response = new HashMap<>();
        response.put("inquiryId", savedInquiry.getId());
        response.put("message", "Thank you for contacting us! We'll get back to you soon.");
        response.put("createdAt", savedInquiry.getCreatedAt());

        return ResponseEntity.ok(ApiResponse.success(
                "Contact inquiry submitted successfully", response));
    }

    /**
     * Admin endpoint - Get all contact inquiries
     */
    @GetMapping("/admin/contact-inquiries")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Page<ContactInquiry>>> getAllInquiries(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status) {
        
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<ContactInquiry> inquiries = status != null && !status.isEmpty()
                ? contactInquiryRepository.findByStatus(ContactInquiry.InquiryStatus.valueOf(status), pageable)
                : contactInquiryRepository.findAll(pageable);

        return ResponseEntity.ok(ApiResponse.success("Contact inquiries retrieved", inquiries));
    }

    /**
     * Admin endpoint - Get inquiry statistics
     */
    @GetMapping("/admin/contact-inquiries/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getInquiryStats() {
        Map<String, Long> stats = new HashMap<>();
        stats.put("new", contactInquiryRepository.countByStatus(ContactInquiry.InquiryStatus.NEW));
        stats.put("inProgress", contactInquiryRepository.countByStatus(ContactInquiry.InquiryStatus.IN_PROGRESS));
        stats.put("resolved", contactInquiryRepository.countByStatus(ContactInquiry.InquiryStatus.RESOLVED));
        stats.put("closed", contactInquiryRepository.countByStatus(ContactInquiry.InquiryStatus.CLOSED));
        stats.put("total", contactInquiryRepository.count());

        return ResponseEntity.ok(ApiResponse.success("Statistics retrieved", stats));
    }

    /**
     * Admin endpoint - Update inquiry status
     */
    @PutMapping("/admin/contact-inquiries/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<ContactInquiry>> updateInquiry(
            @PathVariable Long id,
            @RequestBody Map<String, String> updates) {
        
        ContactInquiry inquiry = contactInquiryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Inquiry not found"));

        if (updates.containsKey("status")) {
            inquiry.setStatus(ContactInquiry.InquiryStatus.valueOf(updates.get("status")));

            if (inquiry.getStatus() == ContactInquiry.InquiryStatus.RESOLVED) {
                inquiry.setResolvedAt(LocalDateTime.now());
            }
        }

        if (updates.containsKey("adminNotes")) {
            inquiry.setAdminNotes(updates.get("adminNotes"));
        }

        ContactInquiry updated = contactInquiryRepository.save(inquiry);
        auditLogService.logAdmin("CONTACT_INQUIRY", id, "UPDATE", Map.of("status", String.valueOf(updated.getStatus())));

        return ResponseEntity.ok(ApiResponse.success("Inquiry updated successfully", updated));
    }
}
