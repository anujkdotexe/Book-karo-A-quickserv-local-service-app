package com.bookkaro.service;

import com.bookkaro.exception.TooManyRequestsException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

/**
 * In-memory fixed-window rate limiter. Counters are per instance and reset on restart.
 */
@Service
public class RateLimiterService {

    private record Window(int attempts, long expiresAt) {}

    private final ConcurrentMap<String, Window> windows = new ConcurrentHashMap<>();

    /**
     * Count one attempt for the key.
     * @return true if this attempt is within the limit
     */
    public boolean tryAcquire(String key, int maxAttempts, Duration window) {
        long now = System.currentTimeMillis();
        Window updated = windows.compute(key, (k, current) ->
                current == null || current.expiresAt() <= now
                        ? new Window(1, now + window.toMillis())
                        : new Window(Math.min(current.attempts() + 1, maxAttempts + 1), current.expiresAt()));
        return updated.attempts() <= maxAttempts;
    }

    public void check(String key, int maxAttempts, Duration window) {
        if (!tryAcquire(key, maxAttempts, window)) {
            throw new TooManyRequestsException("Too many attempts. Please try again later.");
        }
    }

    @Scheduled(fixedDelay = 600_000)
    public void cleanupExpiredEntries() {
        long now = System.currentTimeMillis();
        windows.values().removeIf(window -> window.expiresAt() <= now);
    }
}
