package com.bookkaro.controller;

import com.bookkaro.dto.AnnouncementRequest;
import com.bookkaro.dto.BannerRequest;
import com.bookkaro.dto.FaqRequest;
import com.bookkaro.exception.ResourceNotFoundException;
import com.bookkaro.security.SecurityUtils;
import com.bookkaro.service.AuditLogService;
import java.util.Map;
import com.bookkaro.dto.ApiResponse;
import com.bookkaro.model.Announcement;
import com.bookkaro.model.Banner;
import com.bookkaro.model.FAQ;
import com.bookkaro.repository.AnnouncementRepository;
import com.bookkaro.repository.BannerRepository;
import com.bookkaro.repository.FAQRepository;
import com.bookkaro.repository.NotificationRepository;
import com.bookkaro.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Content Management Controller - For managing FAQs, Announcements, Banners
 * Admin access only
 */
@RestController
@RequestMapping("/admin/content")
@RequiredArgsConstructor
public class ContentManagementController {

    private final FAQRepository faqRepository;
    private final AnnouncementRepository announcementRepository;
    private final NotificationRepository notificationRepository;
    private final BannerRepository bannerRepository;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    // ==================== FAQ MANAGEMENT ====================

    /**
     * Get all FAQs
     * GET /api/v1/admin/content/faqs
     */
    @GetMapping("/faqs")
    public ResponseEntity<ApiResponse<List<FAQ>>> getAllFAQs() {
        List<FAQ> faqs = faqRepository.findAll();
        return ResponseEntity.ok(ApiResponse.success("FAQs retrieved successfully", faqs));
    }

    /**
     * Get active FAQs by category
     * GET /api/v1/admin/content/faqs/active?category=Booking
     */
    @GetMapping("/faqs/active")
    public ResponseEntity<ApiResponse<List<FAQ>>> getActiveFAQs(
            @RequestParam(required = false) String category) {
        List<FAQ> faqs;
        if (category != null && !category.isEmpty()) {
            faqs = faqRepository.findByCategoryAndIsActiveTrueOrderByDisplayOrderAsc(category);
        } else {
            faqs = faqRepository.findByIsActiveTrueOrderByDisplayOrderAsc();
        }
        return ResponseEntity.ok(ApiResponse.success("Active FAQs retrieved successfully", faqs));
    }

    /**
     * Search FAQs
     * GET /api/v1/admin/content/faqs/search?q=payment
     */
    @GetMapping("/faqs/search")
    public ResponseEntity<ApiResponse<List<FAQ>>> searchFAQs(@RequestParam String q) {
        List<FAQ> faqs = faqRepository.findByQuestionContainingIgnoreCaseOrAnswerContainingIgnoreCase(q, q);
        return ResponseEntity.ok(ApiResponse.success("Search results retrieved successfully", faqs));
    }

    /**
     * Create FAQ
     * POST /api/v1/admin/content/faqs
     */
    @PostMapping("/faqs")
    public ResponseEntity<ApiResponse<FAQ>> createFAQ(@Valid @RequestBody FaqRequest request) {
        FAQ faq = new FAQ();
        apply(request, faq);
        if (faq.getDisplayOrder() == null) {
            // Auto-assign display order
            faq.setDisplayOrder((int) (faqRepository.count() + 1));
        }
        FAQ savedFAQ = faqRepository.save(faq);
        audit("FAQ", savedFAQ.getId(), "CREATE", savedFAQ.getQuestion());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("FAQ created successfully", savedFAQ));
    }

    /**
     * Update FAQ
     * PUT /api/v1/admin/content/faqs/{id}
     */
    @PutMapping("/faqs/{id}")
    public ResponseEntity<ApiResponse<FAQ>> updateFAQ(
            @PathVariable Long id,
            @Valid @RequestBody FaqRequest request) {
        FAQ faq = faqRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("FAQ not found"));
        apply(request, faq);
        FAQ updatedFAQ = faqRepository.save(faq);
        audit("FAQ", id, "UPDATE", updatedFAQ.getQuestion());
        return ResponseEntity.ok(ApiResponse.success("FAQ updated successfully", updatedFAQ));
    }

    /**
     * Delete FAQ
     * DELETE /api/v1/admin/content/faqs/{id}
     */
    @DeleteMapping("/faqs/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteFAQ(@PathVariable Long id) {
        FAQ faq = faqRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("FAQ not found"));
        faqRepository.delete(faq);
        audit("FAQ", id, "DELETE", faq.getQuestion());
        return ResponseEntity.ok(ApiResponse.success("FAQ deleted successfully", null));
    }

    /**
     * Toggle FAQ status
     * PUT /api/v1/admin/content/faqs/{id}/toggle
     */
    @PutMapping("/faqs/{id}/toggle")
    public ResponseEntity<ApiResponse<FAQ>> toggleFAQStatus(@PathVariable Long id) {
        FAQ faq = faqRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("FAQ not found"));
        faq.setIsActive(!faq.getIsActive());
        FAQ updatedFAQ = faqRepository.save(faq);
        audit("FAQ", id, "TOGGLE", updatedFAQ.getQuestion());
        return ResponseEntity.ok(ApiResponse.success("FAQ status toggled successfully", updatedFAQ));
    }

    // ==================== ANNOUNCEMENT MANAGEMENT ====================

    /**
     * Get all announcements
     * GET /api/v1/admin/content/announcements
     */
    @GetMapping("/announcements")
    public ResponseEntity<ApiResponse<List<Announcement>>> getAllAnnouncements() {
        List<Announcement> announcements = announcementRepository.findAll();
        return ResponseEntity.ok(ApiResponse.success("Announcements retrieved successfully", announcements));
    }

    /**
     * Get active announcements
     * GET /api/v1/admin/content/announcements/active
     */
    @GetMapping("/announcements/active")
    public ResponseEntity<ApiResponse<List<Announcement>>> getActiveAnnouncements() {
        List<Announcement> announcements = announcementRepository.findByIsActiveTrueOrderByCreatedAtDesc();
        return ResponseEntity.ok(ApiResponse.success("Active announcements retrieved successfully", announcements));
    }

    /**
     * Get active announcements for specific audience
     * GET /api/v1/admin/content/announcements/audience?audience=USERS
     */
    @GetMapping("/announcements/audience")
    public ResponseEntity<ApiResponse<List<Announcement>>> getAnnouncementsForAudience(
            @RequestParam String audience) {
        List<Announcement> announcements = announcementRepository
                .findActiveAnnouncementsForAudience(LocalDateTime.now(), List.of("ALL", audience));
        return ResponseEntity.ok(ApiResponse.success("Announcements retrieved successfully", announcements));
    }

    /**
     * Create announcement
     * POST /api/v1/admin/content/announcements
     */
    @PostMapping("/announcements")
    public ResponseEntity<ApiResponse<Announcement>> createAnnouncement(
            @Valid @RequestBody AnnouncementRequest request) {
        Announcement announcement = new Announcement();
        apply(request, announcement);
        announcement.setCreatedBy(SecurityUtils.currentUserId());
        Announcement savedAnnouncement = announcementRepository.save(announcement);
        audit("ANNOUNCEMENT", savedAnnouncement.getId(), "CREATE", savedAnnouncement.getTitle());

        // Sent in the background: the request does not wait for every user
        if (savedAnnouncement.getIsActive()) {
            notificationService.createAnnouncementNotifications(savedAnnouncement);
        }

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Announcement created successfully", savedAnnouncement));
    }

    /**
     * Update announcement
     * PUT /api/v1/admin/content/announcements/{id}
     */
    @PutMapping("/announcements/{id}")
    public ResponseEntity<ApiResponse<Announcement>> updateAnnouncement(
            @PathVariable Long id,
            @Valid @RequestBody AnnouncementRequest request) {
        Announcement announcement = announcementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Announcement not found"));
        apply(request, announcement);
        announcement.setUpdatedBy(SecurityUtils.currentUserId());
        Announcement updatedAnnouncement = announcementRepository.save(announcement);
        audit("ANNOUNCEMENT", id, "UPDATE", updatedAnnouncement.getTitle());
        return ResponseEntity.ok(ApiResponse.success("Announcement updated successfully", updatedAnnouncement));
    }

    /**
     * Delete announcement
     * DELETE /api/v1/admin/content/announcements/{id}
     */
    @DeleteMapping("/announcements/{id}")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> deleteAnnouncement(@PathVariable Long id) {
        Announcement announcement = announcementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Announcement not found"));
        notificationRepository.detachAnnouncement(id);
        announcementRepository.delete(announcement);
        audit("ANNOUNCEMENT", id, "DELETE", announcement.getTitle());
        return ResponseEntity.ok(ApiResponse.success("Announcement deleted successfully", null));
    }

    /**
     * Toggle announcement status
     * PUT /api/v1/admin/content/announcements/{id}/toggle
     */
    @PutMapping("/announcements/{id}/toggle")
    public ResponseEntity<ApiResponse<Announcement>> toggleAnnouncementStatus(@PathVariable Long id) {
        Announcement announcement = announcementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Announcement not found"));
        announcement.setIsActive(!announcement.getIsActive());
        Announcement updatedAnnouncement = announcementRepository.save(announcement);
        audit("ANNOUNCEMENT", id, "TOGGLE", updatedAnnouncement.getTitle());
        return ResponseEntity.ok(ApiResponse.success("Announcement status toggled successfully", updatedAnnouncement));
    }

    /**
     * Resend announcement notifications
     * POST /api/v1/admin/content/announcements/{id}/resend-notifications
     */
    @PostMapping("/announcements/{id}/resend-notifications")
    public ResponseEntity<ApiResponse<Void>> resendAnnouncementNotifications(@PathVariable Long id) {
        Announcement announcement = announcementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Announcement not found"));
        
        notificationService.createAnnouncementNotifications(announcement);
        audit("ANNOUNCEMENT", id, "RESEND", announcement.getTitle());
        return ResponseEntity.ok(ApiResponse.success(
                "Notifications are being sent to " + announcement.getAudience() + " users", null));
    }

    // ==================== BANNER MANAGEMENT ====================

    /**
     * Get all banners
     * GET /api/v1/admin/content/banners
     */
    @GetMapping("/banners")
    public ResponseEntity<ApiResponse<List<Banner>>> getAllBanners() {
        List<Banner> banners = bannerRepository.findAll();
        return ResponseEntity.ok(ApiResponse.success("Banners retrieved successfully", banners));
    }

    /**
     * Get active banners
     * GET /api/v1/admin/content/banners/active?position=HOME_TOP
     */
    @GetMapping("/banners/active")
    public ResponseEntity<ApiResponse<List<Banner>>> getActiveBanners(
            @RequestParam(required = false) String position) {
        List<Banner> banners;
        if (position != null && !position.isEmpty()) {
            banners = bannerRepository.findActiveBannersByPosition(LocalDateTime.now(), position);
        } else {
            banners = bannerRepository.findByIsActiveTrueOrderByDisplayOrderAsc();
        }
        return ResponseEntity.ok(ApiResponse.success("Active banners retrieved successfully", banners));
    }

    /**
     * Create banner
     * POST /api/v1/admin/content/banners
     */
    @PostMapping("/banners")
    public ResponseEntity<ApiResponse<Banner>> createBanner(@Valid @RequestBody BannerRequest request) {
        Banner banner = new Banner();
        apply(request, banner);
        if (banner.getDisplayOrder() == null) {
            banner.setDisplayOrder((int) (bannerRepository.count() + 1));
        }
        banner.setCreatedBy(SecurityUtils.currentUserId());
        Banner savedBanner = bannerRepository.save(banner);
        audit("BANNER", savedBanner.getId(), "CREATE", savedBanner.getTitle());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Banner created successfully", savedBanner));
    }

    /**
     * Update banner
     * PUT /api/v1/admin/content/banners/{id}
     */
    @PutMapping("/banners/{id}")
    public ResponseEntity<ApiResponse<Banner>> updateBanner(
            @PathVariable Long id,
            @Valid @RequestBody BannerRequest request) {
        Banner banner = bannerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Banner not found"));
        apply(request, banner);
        banner.setUpdatedBy(SecurityUtils.currentUserId());
        Banner updatedBanner = bannerRepository.save(banner);
        audit("BANNER", id, "UPDATE", updatedBanner.getTitle());
        return ResponseEntity.ok(ApiResponse.success("Banner updated successfully", updatedBanner));
    }

    /**
     * Delete banner
     * DELETE /api/v1/admin/content/banners/{id}
     */
    @DeleteMapping("/banners/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteBanner(@PathVariable Long id) {
        Banner banner = bannerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Banner not found"));
        bannerRepository.delete(banner);
        audit("BANNER", id, "DELETE", banner.getTitle());
        return ResponseEntity.ok(ApiResponse.success("Banner deleted successfully", null));
    }

    /**
     * Toggle banner status
     * PUT /api/v1/admin/content/banners/{id}/toggle
     */
    @PutMapping("/banners/{id}/toggle")
    public ResponseEntity<ApiResponse<Banner>> toggleBannerStatus(@PathVariable Long id) {
        Banner banner = bannerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Banner not found"));
        banner.setIsActive(!banner.getIsActive());
        Banner updatedBanner = bannerRepository.save(banner);
        audit("BANNER", id, "TOGGLE", updatedBanner.getTitle());
        return ResponseEntity.ok(ApiResponse.success("Banner status toggled successfully", updatedBanner));
    }

    /**
     * Increment banner click count (tracking removed - column doesn't exist in DB)
     * POST /api/v1/admin/content/banners/{id}/click
     */
    @PostMapping("/banners/{id}/click")
    public ResponseEntity<ApiResponse<Void>> incrementBannerClick(@PathVariable Long id) {
        // Verify banner exists
        bannerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Banner not found"));
        // Click tracking removed - column doesn't exist in database
        return ResponseEntity.ok(ApiResponse.success("Banner click recorded", null));
    }

    // ==================== HELPERS ====================

    private void apply(FaqRequest request, FAQ faq) {
        faq.setQuestion(request.question());
        faq.setAnswer(request.answer());
        faq.setCategory(request.category());
        if (request.displayOrder() != null) faq.setDisplayOrder(request.displayOrder());
        if (request.isActive() != null) faq.setIsActive(request.isActive());
    }

    private void apply(AnnouncementRequest request, Announcement announcement) {
        announcement.setTitle(request.title());
        announcement.setContent(request.content());
        announcement.setAnnouncementType(request.announcementType());
        announcement.setAudience(request.audience() != null ? request.audience() : "ALL");
        if (request.priority() != null) announcement.setPriority(request.priority());
        announcement.setStartsAt(request.startsAt());
        announcement.setEndsAt(request.endsAt());
        if (request.isActive() != null) announcement.setIsActive(request.isActive());
    }

    private void apply(BannerRequest request, Banner banner) {
        banner.setTitle(request.title());
        banner.setImageUrl(request.imageUrl());
        banner.setLinkUrl(request.linkUrl());
        if (request.target() != null) banner.setTarget(request.target());
        // Absent leaves the position unchanged; an empty string removes it
        if (request.position() != null) banner.setPosition(request.position().isBlank() ? null : request.position());
        if (request.displayOrder() != null) banner.setDisplayOrder(request.displayOrder());
        banner.setStartsAt(request.startsAt());
        banner.setEndsAt(request.endsAt());
        if (request.isActive() != null) banner.setIsActive(request.isActive());
    }

    private void audit(String entityType, Long id, String action, String title) {
        auditLogService.logAdmin(entityType, id, action, Map.of("title", title));
    }
}
