package com.meshdrop.scheduler;

import com.meshdrop.room.model.Room;
import com.meshdrop.room.service.RoomService;
import com.meshdrop.websocket.RealtimeGateway;
import com.meshdrop.websocket.SocketEvent;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;

@Component
public class RoomExpiryScheduler {
    private final RoomService roomService;
    private final RealtimeGateway gateway;

    public RoomExpiryScheduler(RoomService roomService, RealtimeGateway gateway) {
        this.roomService = roomService;
        this.gateway = gateway;
    }

    @Scheduled(fixedDelay = 5000)
    public void cleanupExpiredRooms() {
        // Remove expired private rooms and notify clients.
        for (Room expired : roomService.expiredPrivateRooms()) {
            roomService.removeRoom(expired.getId());
            gateway.sendSystem(SocketEvent.broadcast("ROOM_EXPIRED", Map.of(
                "roomId", expired.getId(),
                "expiredAt", Instant.now(),
                "message", "Room expired and has been removed"
            )));
        }
        // Keep lobby list fresh for all users.
        gateway.sendLobby(SocketEvent.broadcast("LOBBY_UPDATED", roomService.listRooms()));
    }
}
