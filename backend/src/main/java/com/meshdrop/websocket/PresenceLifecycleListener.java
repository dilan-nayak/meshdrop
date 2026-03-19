package com.meshdrop.websocket;

import com.meshdrop.room.model.Room;
import com.meshdrop.room.service.RoomException;
import com.meshdrop.room.service.RoomService;
import com.meshdrop.session.model.UserSession;
import com.meshdrop.session.service.SessionService;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.time.Instant;
import java.util.Map;

@Component
public class PresenceLifecycleListener {
    private final SessionService sessionService;
    private final RoomService roomService;
    private final RealtimeGateway gateway;

    public PresenceLifecycleListener(SessionService sessionService, RoomService roomService, RealtimeGateway gateway) {
        this.sessionService = sessionService;
        this.roomService = roomService;
        this.gateway = gateway;
    }

    @EventListener
    public void onDisconnect(SessionDisconnectEvent event) {
        // When tab/browser closes, remove user from room presence immediately.
        String sessionId = event.getSessionId();
        sessionService.removeBySessionId(sessionId).ifPresent(session -> {
            try {
                Room room = roomService.getRequiredActiveRoom(session.getRoomId());
                roomService.leaveRoom(room, session.getClientId());
                gateway.sendRoom(room.getId(), "presence", SocketEvent.broadcast("PRESENCE_LEFT", Map.of(
                    "roomId", room.getId(),
                    "clientId", session.getClientId(),
                    "nickname", session.getNickname(),
                    "timestamp", Instant.now()
                )));
                gateway.sendLobby(SocketEvent.broadcast("LOBBY_UPDATED", roomService.listRooms()));
            } catch (RoomException ignored) {
                // Room may be expired or already removed.
            }
        });
    }
}
