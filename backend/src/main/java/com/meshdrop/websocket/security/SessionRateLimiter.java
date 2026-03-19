package com.meshdrop.websocket.security;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class SessionRateLimiter {
    // Old counters are cleaned to avoid unbounded map growth.
    private static final long STALE_TTL_MS = Duration.ofMinutes(10).toMillis();

    private final Map<String, CounterWindow> windows = new ConcurrentHashMap<>();
    private final Clock clock;

    public SessionRateLimiter() {
        this(Clock.systemUTC());
    }

    SessionRateLimiter(Clock clock) {
        this.clock = clock;
    }

    public boolean allow(String sessionKey, String action, int limit, Duration window) {
        if (sessionKey == null || sessionKey.isBlank() || limit <= 0) {
            return false;
        }
        long now = clock.millis();
        // Keep minimum window size so bad configs do not create near-zero windows.
        long windowMs = Math.max(250L, window.toMillis());
        String key = sessionKey + ":" + action;
        CounterWindow counter = windows.computeIfAbsent(key, unused -> new CounterWindow(now));
        synchronized (counter) {
            // Start a fresh counter when window passed.
            if (now - counter.windowStartMs >= windowMs) {
                counter.windowStartMs = now;
                counter.count.set(0);
            }
            if (counter.count.get() >= limit) {
                counter.lastTouchedMs = now;
                return false;
            }
            counter.count.incrementAndGet();
            counter.lastTouchedMs = now;
            return true;
        }
    }

    @Scheduled(fixedDelay = 60_000)
    void cleanupStaleWindows() {
        long now = clock.millis();
        windows.entrySet().removeIf(entry -> now - entry.getValue().lastTouchedMs > STALE_TTL_MS);
    }

    private static final class CounterWindow {
        private volatile long windowStartMs;
        private volatile long lastTouchedMs;
        private final AtomicInteger count = new AtomicInteger();

        private CounterWindow(long now) {
            this.windowStartMs = now;
            this.lastTouchedMs = now;
        }
    }
}
