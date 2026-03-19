package com.meshdrop.websocket.security;

import com.meshdrop.room.service.RoomException;
import com.meshdrop.room.service.RoomService;
import com.meshdrop.session.model.UserSession;
import com.meshdrop.session.service.SessionService;
import org.springframework.lang.NonNull;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Map;

/**
 * Security gate for inbound STOMP messages.
 *
 * In simple words:
 * - A user can only subscribe to room topics of rooms they joined.
 * - A user can only subscribe to their own private queue.
 * - Flooding from same session or same IP is throttled.
 */
@Component
public class DestinationGuardInterceptor implements ChannelInterceptor {
    private final SessionService sessionService;
    private final RoomService roomService;
    private final SessionRateLimiter rateLimiter;

    public DestinationGuardInterceptor(
        SessionService sessionService,
        RoomService roomService,
        SessionRateLimiter rateLimiter
    ) {
        this.sessionService = sessionService;
        this.roomService = roomService;
        this.rateLimiter = rateLimiter;
    }

    @Override
    public Message<?> preSend(@NonNull Message<?> message, @NonNull MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }

        String sessionId = accessor.getSessionId();
        String destination = accessor.getDestination();
        String ipKey = "ip:" + clientIp(accessor);

        StompCommand command = accessor.getCommand();
        if (command == StompCommand.SUBSCRIBE) {
            // Per-IP + per-session subscription throttling.
            if (!rateLimiter.allow(ipKey, "stomp.subscribe", 90, Duration.ofMinutes(1))
                || !allowSessionKey(sessionId, "stomp.subscribe", 60, Duration.ofMinutes(1))) {
                throw new MessageDeliveryException("Too many subscribe attempts");
            }
            guardSubscribe(sessionId, destination);
        } else if (command == StompCommand.SEND) {
            // Generic anti-flood guard before controller-level fine-grained limits.
            if (!rateLimiter.allow(ipKey, "stomp.send", 300, Duration.ofMinutes(1))
                || !allowSessionKey(sessionId, "stomp.send", 240, Duration.ofMinutes(1))) {
                throw new MessageDeliveryException("Too many websocket send operations");
            }
            guardSend(sessionId, destination);
        }

        return message;
    }

    private void guardSubscribe(String sessionId, String destination) {
        if (destination == null || destination.isBlank()) {
            throw new MessageDeliveryException("Destination is required");
        }
        if ("/topic/lobby".equals(destination) || "/topic/system".equals(destination)) {
            return;
        }
        if (destination.startsWith("/topic/clients/")) {
            // Only the owner can subscribe to their own client events topic.
            UserSession session = requireSession(sessionId);
            String clientId = extractClientId(destination);
            if (clientId == null || !clientId.equals(session.getClientId())) {
                throw new MessageDeliveryException("Not authorized for this client topic");
            }
            return;
        }
        if ("/user/queue/events".equals(destination)) {
            // Allow early subscription so client can receive SESSION_INITIALIZED right after init call.
            return;
        }
        if (destination.startsWith("/topic/rooms/")) {
            UserSession session = requireSession(sessionId);
            String roomId = extractRoomId(destination);
            if (roomId == null) {
                throw new MessageDeliveryException("Invalid room topic");
            }
            try {
                boolean member = roomService.getRequiredActiveRoom(roomId).hasMember(session.getClientId());
                if (!member) {
                    throw new MessageDeliveryException("Not authorized for this room topic");
                }
            } catch (RoomException e) {
                throw new MessageDeliveryException("Room topic is not available");
            }
            return;
        }
        throw new MessageDeliveryException("Subscription to this destination is not allowed");
    }

    private void guardSend(String sessionId, String destination) {
        if (destination == null || destination.isBlank()) {
            throw new MessageDeliveryException("Destination is required");
        }
        if (!destination.startsWith("/app/")) {
            throw new MessageDeliveryException("Only /app destinations are allowed");
        }
        // Session init is the only call allowed before a session is registered.
        if ("/app/session/init".equals(destination)) {
            return;
        }
        requireSession(sessionId);
    }

    private UserSession requireSession(String sessionId) {
        return sessionService.findBySessionId(sessionId)
            .orElseThrow(() -> new MessageDeliveryException("Initialize session first"));
    }

    private boolean allowSessionKey(String sessionId, String action, int limit, Duration window) {
        // Some early SUBSCRIBE/SEND frames may come before session id is fully attached.
        // We do not hard-fail those frames here; destination guards still enforce room/client access.
        if (sessionId == null || sessionId.isBlank()) {
            return true;
        }
        return rateLimiter.allow(sessionId, action, limit, window);
    }

    private String clientIp(StompHeaderAccessor accessor) {
        Map<String, Object> attrs = accessor.getSessionAttributes();
        if (attrs == null) {
            return "unknown";
        }
        Object value = attrs.get("clientIp");
        return value == null ? "unknown" : value.toString();
    }

    private String extractRoomId(String destination) {
        // Expected format: /topic/rooms/{roomId}/{channel}
        String[] parts = destination.split("/");
        if (parts.length < 5) {
            return null;
        }
        return parts[3];
    }

    private String extractClientId(String destination) {
        // Expected format: /topic/clients/{clientId}/events
        String[] parts = destination.split("/");
        if (parts.length < 5) {
            return null;
        }
        return parts[3];
    }
}
