package com.bookkaro.service;

import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import java.util.Set;
import com.bookkaro.dto.NotificationDto;
import com.bookkaro.exception.ResourceNotFoundException;
import com.bookkaro.model.Announcement;
import com.bookkaro.model.Booking;
import com.bookkaro.model.Notification;
import com.bookkaro.model.User;
import com.bookkaro.repository.NotificationRepository;
import com.bookkaro.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    
    // Store active SSE connections: one per open tab, per user
    private final Map<Long, Set<SseEmitter>> emitters = new ConcurrentHashMap<>();

    /**
     * Subscribe to real-time notifications via SSE
     */
    public SseEmitter subscribe(Long userId) {
        SseEmitter emitter = new SseEmitter(60 * 60 * 1000L); // 1 hour timeout
        emitters.compute(userId, (id, set) -> {
            Set<SseEmitter> target = set != null ? set : ConcurrentHashMap.newKeySet();
            target.add(emitter);
            return target;
        });

        emitter.onCompletion(() -> remove(userId, emitter));
        emitter.onTimeout(() -> remove(userId, emitter));
        emitter.onError((e) -> remove(userId, emitter));

        // Send initial connection event
        send(userId, emitter, SseEmitter.event().name("INIT").data("Connected to notifications"));

        return emitter;
    }

    /**
     * Keeps idle streams from being closed by proxies and drops dead ones
     */
    @Scheduled(fixedDelay = 30_000)
    public void heartbeat() {
        emitters.forEach((userId, set) ->
                set.forEach(emitter -> send(userId, emitter, SseEmitter.event().comment("ping"))));
    }

    /**
     * Push event to client
     */
    private void pushEvent(Long userId, NotificationDto dto) {
        Set<SseEmitter> set = emitters.get(userId);
        if (set != null) {
            set.forEach(emitter -> send(userId, emitter, SseEmitter.event().name("NOTIFICATION").data(dto)));
        }
    }

    private void send(Long userId, SseEmitter emitter, SseEmitter.SseEventBuilder event) {
        try {
            emitter.send(event);
        } catch (IOException | IllegalStateException e) {
            remove(userId, emitter);
        }
    }

    private void remove(Long userId, SseEmitter emitter) {
        emitters.computeIfPresent(userId, (id, set) -> {
            set.remove(emitter);
            return set.isEmpty() ? null : set;
        });
    }

    /**
     * Convert Notification entity to DTO
     */
    private NotificationDto toDto(Notification notification) {
        return NotificationDto.builder()
            .id(notification.getId())
            .type(notification.getType())
            .title(notification.getTitle())
            .message(notification.getMessage())
            .isRead(notification.getIsRead())
            .createdAt(notification.getCreatedAt())
            .readAt(notification.getReadAt())
            .userId(notification.getUser() != null ? notification.getUser().getId() : null)
            .announcementId(notification.getAnnouncement() != null ? notification.getAnnouncement().getId() : null)
            .bookingId(notification.getBooking() != null ? notification.getBooking().getId() : null)
            .build();
    }

    /**
     * Get all notifications for a user
     */
    public Page<Notification> getUserNotifications(Long userId, Pageable pageable) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return notificationRepository.findByUserAndDeletedAtIsNullOrderByCreatedAtDesc(user, pageable);
    }

    /**
     * Get all notifications for a user as DTOs
     */
    public List<NotificationDto> getUserNotificationsAsDto(Long userId, Pageable pageable) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Page<Notification> notificationsPage = notificationRepository.findByUserAndDeletedAtIsNullOrderByCreatedAtDesc(user, pageable);
        return notificationsPage.getContent().stream()
            .map(this::toDto)
            .collect(Collectors.toList());
    }

    /**
     * Get unread notification count
     */
    public Long getUnreadCount(Long userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return notificationRepository.countByUserAndIsReadFalseAndDeletedAtIsNull(user);
    }

    /**
     * Get recent notifications (both read and unread for dropdown)
     */
    public List<NotificationDto> getRecentNotifications(Long userId, int limit) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        PageRequest page = PageRequest.of(0, Math.max(1, Math.min(limit, 1000)));
        return notificationRepository.findByUserAndDeletedAtIsNullOrderByCreatedAtDesc(user, page)
            .getContent().stream().map(this::toDto).collect(Collectors.toList());
    }

    /**
     * Get all notifications, newest first, up to the limit
     */
    public List<NotificationDto> getAllNotifications(Long userId, int limit) {
        return getRecentNotifications(userId, limit);
    }

    /**
     * Get notification by ID for specific user
     */
    public NotificationDto getNotificationById(Long notificationId, Long userId) {
        // Validate user exists
        userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        
        Notification notification = notificationRepository.findById(notificationId)
            .orElse(null);
        
        if (notification == null || !notification.getUser().getId().equals(userId) || notification.getDeletedAt() != null) {
            return null;
        }
        
        return toDto(notification);
    }

    /**
     * Mark notification as read
     */
    @Transactional
    public void markAsRead(Long notificationId, Long userId) {
        int updated = notificationRepository.markAsRead(notificationId, userId);
        if (updated == 0) {
            throw new ResourceNotFoundException("Notification not found or access denied");
        }
    }

    /**
     * Mark all notifications as read
     */
    @Transactional
    public void markAllAsRead(Long userId) {
        notificationRepository.markAllAsRead(userId);
    }

    /**
     * Delete (soft delete) notification
     */
    @Transactional
    public void deleteNotification(Long notificationId, Long userId) {
        int deleted = notificationRepository.softDelete(notificationId, userId);
        if (deleted == 0) {
            throw new ResourceNotFoundException("Notification not found or access denied");
        }
    }

    /**
     * Clear all notifications (soft delete)
     */
    @Transactional
    public void clearAllNotifications(Long userId) {
        notificationRepository.softDeleteAll(userId);
    }

    /**
     * Create notification for user
     */
    @Transactional
    public Notification createNotification(Long userId, String type, String title, String message, 
                                          Long bookingId, Long announcementId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Notification notification = Notification.builder()
            .user(user)
            .type(type)
            .title(title)
            .message(message)
            .isRead(false)
            .build();

        Notification saved = notificationRepository.save(notification);
        pushEvent(userId, toDto(saved));
        return saved;
    }

    /**
     * Create announcement notification for all users. Runs in the background.
     */
    @Async
    @Transactional
    public void createAnnouncementNotifications(Announcement announcement) {
        List<User> targetUsers;
        
        // Determine target audience
        if ("ALL".equals(announcement.getAudience())) {
            targetUsers = userRepository.findAll();
        } else if ("USERS".equals(announcement.getAudience())) {
            targetUsers = userRepository.findByRole(User.UserRole.USER);
        } else if ("VENDORS".equals(announcement.getAudience())) {
            targetUsers = userRepository.findByRole(User.UserRole.VENDOR);
        } else if ("ADMINS".equals(announcement.getAudience())) {
            targetUsers = userRepository.findByRole(User.UserRole.ADMIN);
        } else {
            return; // Unknown audience
        }

        List<Notification> notifications = targetUsers.stream()
            .filter(user -> Boolean.TRUE.equals(user.getIsActive()))
            .map(user -> Notification.builder()
                .user(user)
                .type(Notification.NotificationType.ANNOUNCEMENT)
                .title(announcement.getTitle())
                .message(announcement.getContent())
                .announcement(announcement)
                .isRead(false)
                .build())
            .collect(Collectors.toList());

        notificationRepository.saveAll(notifications)
            .forEach(saved -> pushEvent(saved.getUser().getId(), toDto(saved)));
    }

    /**
     * Create booking status notification
     */
    @Transactional
    public void createBookingNotification(Booking booking, String type, String title, String message) {
        Notification notification = Notification.builder()
            .user(booking.getUser())
            .type(type)
            .title(title)
            .message(message)
            .booking(booking)
            .isRead(false)
            .build();
        Notification saved = notificationRepository.save(notification);
        pushEvent(booking.getUser().getId(), toDto(saved));
    }
}
