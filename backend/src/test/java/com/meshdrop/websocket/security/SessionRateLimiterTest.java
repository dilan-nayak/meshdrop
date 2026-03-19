package com.meshdrop.websocket.security;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SessionRateLimiterTest {

    @Test
    void blocksWhenLimitExceededWithinWindow() {
        SessionRateLimiter limiter = new SessionRateLimiter(fixedClock("2026-03-18T10:00:00Z"));

        assertTrue(limiter.allow("ws-1", "chat.send", 2, Duration.ofSeconds(10)));
        assertTrue(limiter.allow("ws-1", "chat.send", 2, Duration.ofSeconds(10)));
        assertFalse(limiter.allow("ws-1", "chat.send", 2, Duration.ofSeconds(10)));
    }

    @Test
    void resetsCounterAfterWindowElapsed() {
        MutableClock clock = new MutableClock(Instant.parse("2026-03-18T10:00:00Z"));
        SessionRateLimiter limiter = new SessionRateLimiter(clock);

        assertTrue(limiter.allow("ws-2", "room.join", 1, Duration.ofSeconds(1)));
        assertFalse(limiter.allow("ws-2", "room.join", 1, Duration.ofSeconds(1)));

        clock.plusMillis(1200);
        assertTrue(limiter.allow("ws-2", "room.join", 1, Duration.ofSeconds(1)));
    }

    @Test
    void actionsAreIsolated() {
        SessionRateLimiter limiter = new SessionRateLimiter(fixedClock("2026-03-18T10:00:00Z"));

        assertTrue(limiter.allow("ws-3", "chat.send", 1, Duration.ofSeconds(10)));
        assertTrue(limiter.allow("ws-3", "room.join", 1, Duration.ofSeconds(10)));
        assertFalse(limiter.allow("ws-3", "chat.send", 1, Duration.ofSeconds(10)));
    }

    private static Clock fixedClock(String iso) {
        return Clock.fixed(Instant.parse(iso), ZoneOffset.UTC);
    }

    private static final class MutableClock extends Clock {
        private Instant now;

        private MutableClock(Instant now) {
            this.now = now;
        }

        void plusMillis(long millis) {
            now = now.plusMillis(millis);
        }

        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }
}

