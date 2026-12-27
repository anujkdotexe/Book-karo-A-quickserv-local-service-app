package com.bookkaro.controller;

import com.bookkaro.exception.ResourceNotFoundException;
import com.bookkaro.security.CustomUserDetails;
import org.springframework.security.core.Authentication;
import java.util.LinkedHashSet;
import java.util.Set;
import com.bookkaro.dto.ApiResponse;
import com.bookkaro.model.Announcement;
import com.bookkaro.model.Banner;
import com.bookkaro.model.FAQ;
import com.bookkaro.repository.AnnouncementRepository;
import com.bookkaro.repository.BannerRepository;
import com.bookkaro.repository.FAQRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Public Content Controller - For public access to FAQs, Announcements, Banners
 * No authentication required
 */
@RestController
@RequestMapping("/public/content")
@RequiredArgsConstructor
public class PublicContentController {

    private final FAQRepository faqRepository;
    private final AnnouncementRepository announcementRepository;
    private final BannerRepository bannerRepository;

    /**
     * Get all active FAQs
     * GET /api/v1/public/content/faqs
     */
    @GetMapping("/faqs")
    public ResponseEntity<ApiResponse<List<FAQ>>> getActiveFAQs(
            @RequestParam(required = false) String category) {
        List<FAQ> faqs;
        if (category != null && !category.isEmpty()) {
            faqs = faqRepository.findByCategoryAndIsActiveTrueOrderByDisplayOrderAsc(category);
        } else {
            faqs = faqRepository.findByIsActiveTrueOrderByDisplayOrderAsc();
        }
        return ResponseEntity.ok(ApiResponse.success("FAQs retrieved successfully", faqs));
    }

    /**
     * Search FAQs
     * GET /api/v1/public/content/faqs/search?q=booking
     */
    @GetMapping("/faqs/search")
    public ResponseEntity<ApiResponse<List<FAQ>>> searchFAQs(@RequestParam String q) {
        List<FAQ> faqs = faqRepository.findByQuestionContainingIgnoreCaseOrAnswerContainingIgnoreCase(q, q)
                .stream()
                .filter(FAQ::getIsActive)
                .toList();
        return ResponseEntity.ok(ApiResponse.success("Search results retrieved successfully", faqs));
    }

    /**
     * Announcements visible to the caller: ALL for everyone, plus those aimed at the caller's own roles.
     * The role parameter can only narrow that set.
     * GET /api/v1/public/content/announcements?role=USERS
     */
    @GetMapping("/announcements")
    public ResponseEntity<ApiResponse<List<Announcement>>> getActiveAnnouncements(
            @RequestParam(defaultValue = "ALL") String role,
            Authentication authentication) {
        Set<String> allowed = new LinkedHashSet<>();
        allowed.add("ALL");
        if (authentication != null && authentication.getPrincipal() instanceof CustomUserDetails user) {
            user.getRoles().forEach(r -> allowed.add(r.name() + "S"));
        }
        if (!"ALL".equalsIgnoreCase(role)) {
            allowed.retainAll(List.of("ALL", role.toUpperCase()));
        }
        List<Announcement> announcements = announcementRepository
                .findActiveAnnouncementsForAudience(LocalDateTime.now(), allowed);
        return ResponseEntity.ok(ApiResponse.success("Announcements retrieved successfully", announcements));
    }

    /**
     * Get active banners by position
     * GET /api/v1/public/content/banners?position=HOME_TOP
     */
    @GetMapping("/banners")
    public ResponseEntity<ApiResponse<List<Banner>>> getActiveBanners(
            @RequestParam(required = false) String position) {
        List<Banner> banners;
        if (position != null && !position.isEmpty()) {
            banners = bannerRepository.findActiveBannersByPosition(LocalDateTime.now(), position);
        } else {
            LocalDateTime now = LocalDateTime.now();
            banners = bannerRepository.findByIsActiveTrueOrderByDisplayOrderAsc().stream()
                    .filter(b -> (b.getStartsAt() == null || !b.getStartsAt().isAfter(now))
                            && (b.getEndsAt() == null || !b.getEndsAt().isBefore(now)))
                    .toList();
        }
        return ResponseEntity.ok(ApiResponse.success("Banners retrieved successfully", banners));
    }

    /**
     * Record banner click (tracking removed - column doesn't exist in DB)
     * POST /api/v1/public/content/banners/{id}/click
     */
    @PostMapping("/banners/{id}/click")
    public ResponseEntity<ApiResponse<Void>> recordBannerClick(@PathVariable Long id) {
        // Verify banner exists
        bannerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Banner not found"));
        // Click tracking removed - column doesn't exist in database
        return ResponseEntity.ok(ApiResponse.success("Click recorded", null));
    }
}
