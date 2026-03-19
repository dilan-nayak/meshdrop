package com.meshdrop.websocket;

import com.meshdrop.chat.dto.ChatMessage;
import com.meshdrop.chat.service.ChatService;
import com.meshdrop.common.SafeText;
import com.meshdrop.room.dto.RoomSnapshotDto;
import com.meshdrop.room.model.Room;
import com.meshdrop.room.service.RoomException;
import com.meshdrop.room.service.RoomService;
import com.meshdrop.session.model.UserSession;
import com.meshdrop.session.service.SessionService;
import com.meshdrop.websocket.security.SessionRateLimiter;
import jakarta.validation.Valid;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.stereotype.Controller;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;

@Controller
public class RealtimeController {
    private final SessionService sessionService;
    private final RoomService roomService;
    private final ChatService chatService;
    private final RealtimeGateway gateway;
    private final SessionRateLimiter rateLimiter;

    public RealtimeController(
        SessionService sessionService,
        RoomService roomService,
        ChatService chatService,
        RealtimeGateway gateway,
        SessionRateLimiter rateLimiter
    ) {
        this.sessionService = sessionService;
        this.roomService = roomService;
        this.chatService = chatService;
        this.gateway = gateway;
        this.rateLimiter = rateLimiter;
    }

    @MessageMapping("/session/init")
    public void init(@Header("simpSessionId") String sessionId, @Valid ClientRequests.InitRequest request) {
        // Limit repeated init spam from one websocket session.
        if (!allow(sessionId, "session.init", 8, Duration.ofSeconds(30))) {
            return;
        }

        String nickname = SafeText.normalize(request.nickname());
        String clientKey = SafeText.normalize(request.clientKey());
        if (nickname.isBlank() || clientKey.isBlank()) {
            return;
        }

        UserSession session = sessionService.register(sessionId, nickname, clientKey);

        // Default room is global.
        Room targetRoom = roomService.getRequiredActiveRoom(RoomService.GLOBAL_ROOM_ID);
        String preferredRoomId = SafeText.normalize(request.preferredRoomId());
        String preferredPassword = request.preferredRoomPassword() == null ? null : SafeText.normalize(request.preferredRoomPassword());

        // Restore room directly during session init.
        // This avoids UI flicker where client briefly sees global room and then switches back.
        if (!preferredRoomId.isBlank() && !RoomService.GLOBAL_ROOM_ID.equals(preferredRoomId)) {
            try {
                Room preferred = roomService.getRequiredActiveRoom(preferredRoomId);
                roomService.joinRoom(preferred, session, preferredPassword);
                targetRoom = preferred;
            } catch (RoomException ignored) {
                // If restore fails (expired/wrong password/not found), quietly fall back to global.
                roomService.joinRoom(targetRoom, session, null);
            }
        } else {
            roomService.joinRoom(targetRoom, session, null);
        }

        gateway.sendRoom(
            targetRoom.getId(),
            "presence",
            SocketEvent.broadcast("PRESENCE_JOINED", Map.of(
                "roomId", targetRoom.getId(),
                "clientId", session.getClientId(),
                "nickname", session.getNickname(),
                "timestamp", Instant.now()
            ))
        );
        publishLobby();

        RoomSnapshotDto snapshot = roomService.toSnapshot(targetRoom);
        // Keep bootstrapId filter on client side; only the correct tab accepts this payload.
        gateway.sendSystem(SocketEvent.broadcast("SESSION_INITIALIZED", Map.of(
            "bootstrapId", request.bootstrapId(),
            "clientId", session.getClientId(),
            "nickname", session.getNickname(),
            "activeRoomId", targetRoom.getId(),
            "roomSnapshot", snapshot,
            "lobby", roomService.listRooms()
        )));
    }

    @MessageMapping("/session/nickname")
    public void updateNickname(@Header("simpSessionId") String sessionId, @Valid ClientRequests.UpdateNicknameRequest request) {
        UserSession session = requireSession(sessionId);
        if (!allowOrReject(session, "session.nickname", 10, Duration.ofMinutes(1))) {
            return;
        }
        String nickname = SafeText.normalize(request.nickname());
        if (nickname.isBlank()) {
            sendError(session.getClientId(), "VALIDATION_FAILED", "Nickname cannot be empty");
            return;
        }
        session.setNickname(nickname);
        try {
            // Update current room member list so everybody sees new name.
            Room room = roomService.getRequiredActiveRoom(session.getRoomId());
            roomService.updateMemberNickname(room, session.getClientId(), session.getSessionId(), session.getNickname());
            gateway.sendRoom(room.getId(), "presence", SocketEvent.broadcast("PRESENCE_UPDATED", Map.of(
                "roomId", room.getId(),
                "clientId", session.getClientId(),
                "nickname", session.getNickname(),
                "timestamp", Instant.now()
            )));
            gateway.sendClient(session.getClientId(), SocketEvent.direct("NICKNAME_UPDATED", session.getClientId(), Map.of(
                "nickname", session.getNickname()
            )));
            publishLobby();
        } catch (RoomException e) {
            sendError(session.getClientId(), e.getCode(), e.getMessage());
        }
    }

    @MessageMapping("/room/create")
    public void createRoom(@Header("simpSessionId") String sessionId, @Valid ClientRequests.CreateRoomRequest request) {
        UserSession session = requireSession(sessionId);
        if (!allowOrReject(session, "room.create", 5, Duration.ofMinutes(1))) {
            return;
        }
        String roomName = SafeText.normalize(request.name());
        String roomPassword = request.password() == null ? null : SafeText.normalize(request.password());
        if (roomName.isBlank()) {
            sendError(session.getClientId(), "VALIDATION_FAILED", "Room name cannot be empty");
            return;
        }

        Room room = roomService.createPrivateRoom(roomName, roomPassword);
        try {
            // Leave previous room first, then join new room.
            Room current = roomService.getRequiredActiveRoom(session.getRoomId());
            roomService.leaveRoom(current, session.getClientId());
            gateway.sendRoom(current.getId(), "presence", SocketEvent.broadcast("PRESENCE_LEFT", Map.of(
                "roomId", current.getId(),
                "clientId", session.getClientId(),
                "nickname", session.getNickname(),
                "timestamp", Instant.now()
            )));
        } catch (RoomException ignored) {
            session.setRoomId(RoomService.GLOBAL_ROOM_ID);
        }
        roomService.joinRoom(room, session, roomPassword);
        gateway.sendRoom(room.getId(), "presence", SocketEvent.broadcast("PRESENCE_JOINED", Map.of(
            "roomId", room.getId(),
            "clientId", session.getClientId(),
            "nickname", session.getNickname(),
            "timestamp", Instant.now()
        )));
        publishLobby();
        gateway.sendClient(session.getClientId(), SocketEvent.direct("ROOM_CREATED", session.getClientId(), roomService.toSnapshot(room)));
    }

    @MessageMapping("/room/join")
    public void joinRoom(@Header("simpSessionId") String sessionId, @Valid ClientRequests.JoinRoomRequest request) {
        UserSession session = requireSession(sessionId);
        if (!allowOrReject(session, "room.join", 30, Duration.ofMinutes(1))) {
            return;
        }
        String roomId = SafeText.normalize(request.roomId());
        String roomPassword = request.password() == null ? null : SafeText.normalize(request.password());
        try {
            Room target = roomService.getRequiredActiveRoom(roomId);
            if (!session.getRoomId().equals(target.getId())) {
                try {
                    // Move user out from previous room presence before joining target room.
                    Room current = roomService.getRequiredActiveRoom(session.getRoomId());
                    roomService.leaveRoom(current, session.getClientId());
                    gateway.sendRoom(current.getId(), "presence", SocketEvent.broadcast("PRESENCE_LEFT", Map.of(
                        "roomId", current.getId(),
                        "clientId", session.getClientId(),
                        "nickname", session.getNickname(),
                        "timestamp", Instant.now()
                    )));
                } catch (RoomException ignored) {
                    session.setRoomId(RoomService.GLOBAL_ROOM_ID);
                }
            }

            roomService.joinRoom(target, session, roomPassword);
            RoomSnapshotDto snapshot = roomService.toSnapshot(target);
            // Send snapshot only to joining client.
            gateway.sendClient(session.getClientId(), SocketEvent.direct("ROOM_SNAPSHOT", session.getClientId(), snapshot));
            gateway.sendRoom(target.getId(), "presence", SocketEvent.broadcast("PRESENCE_JOINED", Map.of(
                "roomId", target.getId(),
                "clientId", session.getClientId(),
                "nickname", session.getNickname(),
                "timestamp", Instant.now()
            )));
            publishLobby();
        } catch (RoomException e) {
            sendError(session.getClientId(), e.getCode(), e.getMessage());
        }
    }

    @MessageMapping("/room/leave")
    public void leaveRoom(@Header("simpSessionId") String sessionId, @Valid ClientRequests.LeaveRoomRequest request) {
        UserSession session = requireSession(sessionId);
        if (!allowOrReject(session, "room.leave", 30, Duration.ofMinutes(1))) {
            return;
        }
        String roomId = SafeText.normalize(request.roomId());
        if (!session.getRoomId().equals(roomId)) {
            sendError(session.getClientId(), "ROOM_MISMATCH", "You are not currently in this room");
            return;
        }

        Room room = roomService.getRequiredActiveRoom(roomId);
        roomService.leaveRoom(room, session.getClientId());
        gateway.sendRoom(room.getId(), "presence", SocketEvent.broadcast("PRESENCE_LEFT", Map.of(
            "roomId", room.getId(),
            "clientId", session.getClientId(),
            "nickname", session.getNickname(),
            "timestamp", Instant.now()
        )));

        Room global = roomService.getRequiredActiveRoom(RoomService.GLOBAL_ROOM_ID);
        roomService.joinRoom(global, session, null);
        gateway.sendClient(session.getClientId(), SocketEvent.direct("ROOM_SNAPSHOT", session.getClientId(), roomService.toSnapshot(global)));
        gateway.sendRoom(global.getId(), "presence", SocketEvent.broadcast("PRESENCE_JOINED", Map.of(
            "roomId", global.getId(),
            "clientId", session.getClientId(),
            "nickname", session.getNickname(),
            "timestamp", Instant.now()
        )));
        publishLobby();
    }

    @MessageMapping("/chat/send")
    public void sendChat(@Header("simpSessionId") String sessionId, @Valid ClientRequests.SendChatRequest request) {
        UserSession session = requireSession(sessionId);
        if (!allowOrReject(session, "chat.send", 45, Duration.ofSeconds(10))) {
            return;
        }
        String roomId = SafeText.normalize(request.roomId());
        String text = SafeText.normalize(request.text());
        if (text.isBlank()) {
            sendError(session.getClientId(), "VALIDATION_FAILED", "Message cannot be empty");
            return;
        }
        if (!session.getRoomId().equals(roomId)) {
            sendError(session.getClientId(), "ROOM_MISMATCH", "Join the room before sending messages");
            return;
        }

        Room room = roomService.getRequiredActiveRoom(roomId);
        ChatMessage message = chatService.createChat(room.getId(), session, text);
        roomService.addMessage(room, message);
        // Broadcast chat message to all users inside this room channel.
        gateway.sendRoom(room.getId(), "chat", SocketEvent.broadcast("CHAT_MESSAGE", message));
    }

    @MessageMapping("/snippet/share")
    public void shareSnippet(@Header("simpSessionId") String sessionId, @Valid ClientRequests.ShareSnippetRequest request) {
        UserSession session = requireSession(sessionId);
        if (!allowOrReject(session, "snippet.share", 20, Duration.ofMinutes(1))) {
            return;
        }
        String roomId = SafeText.normalize(request.roomId());
        String text = SafeText.normalize(request.text());
        if (text.isBlank()) {
            sendError(session.getClientId(), "VALIDATION_FAILED", "Shared text cannot be empty");
            return;
        }
        if (!session.getRoomId().equals(roomId)) {
            sendError(session.getClientId(), "ROOM_MISMATCH", "Join the room before sharing text");
            return;
        }

        Room room = roomService.getRequiredActiveRoom(roomId);
        ChatMessage snippet = chatService.createSnippet(room.getId(), session, text);
        roomService.addMessage(room, snippet);
        // Snippet uses same chat channel; frontend renders by messageType.
        gateway.sendRoom(room.getId(), "chat", SocketEvent.broadcast("CHAT_MESSAGE", snippet));
    }

    private UserSession requireSession(String sessionId) {
        return sessionService.findBySessionId(sessionId)
            .orElseThrow(() -> new RoomException("SESSION_NOT_INITIALIZED", "Initialize session first"));
    }

    private boolean allow(String sessionId, String action, int limit, Duration window) {
        return rateLimiter.allow(sessionId, action, limit, window);
    }

    private boolean allowOrReject(UserSession session, String action, int limit, Duration window) {
        if (allow(session.getSessionId(), action, limit, window)) {
            return true;
        }
        // Uniform friendly response for rate-limited actions.
        sendError(session.getClientId(), "RATE_LIMITED", "Too many requests. Slow down and retry.");
        return false;
    }

    private void publishLobby() {
        gateway.sendLobby(SocketEvent.broadcast("LOBBY_UPDATED", roomService.listRooms()));
    }

    private void sendError(String clientId, String code, String message) {
        gateway.sendClient(clientId, SocketEvent.direct("ERROR", clientId, Map.of(
            "code", code,
            "message", message
        )));
    }
}
