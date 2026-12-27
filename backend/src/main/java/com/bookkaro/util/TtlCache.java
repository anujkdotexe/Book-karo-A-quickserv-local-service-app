package com.bookkaro.util;

import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.function.Supplier;

/** Small in-memory cache for expensive read-only reports. Keys must come from a bounded set. */
public class TtlCache<T> {

    private record Entry<T>(T value, long expiresAt) {}

    private final ConcurrentMap<String, Entry<T>> entries = new ConcurrentHashMap<>();
    private final long ttlMillis;

    public TtlCache(Duration ttl) {
        this.ttlMillis = ttl.toMillis();
    }

    public T get(String key, Supplier<T> loader) {
        long now = System.currentTimeMillis();
        Entry<T> entry = entries.get(key);
        if (entry != null && entry.expiresAt() > now) {
            return entry.value();
        }
        T value = loader.get();
        entries.put(key, new Entry<>(value, now + ttlMillis));
        return value;
    }
}
