package com.meshdrop.room.service;

import com.meshdrop.chat.dto.ChatMessage;
import com.meshdrop.common.Passwords;
import com.meshdrop.room.dto.RoomMemberDto;
import com.meshdrop.room.dto.RoomSnapshotDto;
import com.meshdrop.room.dto.RoomSummaryDto;
import com.meshdrop.room.model.Room;
import com.meshdrop.room.model.RoomMember;
import com.meshdrop.room.model.RoomType;
import com.meshdrop.room.store.RoomStore;
import com.meshdrop.session.model.UserSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class RoomService {
    public static final String GLOBAL_ROOM_ID = "global";

    private final RoomStore roomStore;
    private final Duration privateRoomTtl;

    public RoomService(RoomStore roomStore, @Value("${meshdrop.room.private-ttl-minutes:60}") long ttlMinutes) {
        this.roomStore = roomStore;
        this.privateRoomTtl = Duration.ofMinutes(ttlMinutes);
        // Create the always-available room on backend startup.
        initializeGlobalRoom();
    }

    private void initializeGlobalRoom() {
        Room global = new Room(
            GLOBAL_ROOM_ID,
            "Global Lobby",
            RoomType.GLOBAL,
            null,
            Instant.now(),
            null
        );
        roomStore.put(global);
    }

    public Room createPrivateRoom(String name, String password) {
        String roomId = "room-" + UUID.randomUUID().toString().substring(0, 8);
        Instant now = Instant.now();
        // Password is optional. If present, store only hash.
        String passwordHash = (password == null || password.isBlank()) ? null : Passwords.hash(password);
        Room room = new Room(
            roomId,
            name.trim(),
            RoomType.PRIVATE,
            passwordHash,
            now,
            now.plus(privateRoomTtl)
        );
        roomStore.put(room);
        return room;
    }

    public Room getRequiredActiveRoom(String roomId) {
        Room room = roomStore.findById(roomId).orElseThrow(() -> new RoomException("ROOM_NOT_FOUND", "Room not found"));
        if (room.isExpired(Instant.now())) {
            throw new RoomException("ROOM_EXPIRED", "Room has expired");
        }
        return room;
    }

    public void joinRoom(Room room, UserSession session, String password) {
        if (room.getRoomType() == RoomType.PRIVATE && room.getPasswordHash() != null) {
            // Verify against salted PBKDF2 hash stored in room metadata.
            if (!Passwords.verify(password == null ? "" : password, room.getPasswordHash())) {
                throw new RoomException("PASSWORD_INCORRECT", "Incorrect room password");
            }
        }
        room.upsertMember(new RoomMember(session.getClientId(), session.getSessionId(), session.getNickname()));
        // Keep active room on session so later checks can verify room membership quickly.
        session.setRoomId(room.getId());
    }

    public void leaveRoom(Room room, String clientId) {
        room.removeMember(clientId);
    }

    public void updateMemberNickname(Room room, String clientId, String sessionId, String nickname) {
        room.upsertMember(new RoomMember(clientId, sessionId, nickname));
    }

    public List<RoomSummaryDto> listRooms() {
        // Lobby should not show expired rooms.
        return roomStore.all().stream()
            .filter(room -> !room.isExpired(Instant.now()))
            .sorted(Comparator.comparing(Room::getCreatedAt))
            .map(room -> new RoomSummaryDto(
                room.getId(),
                room.getName(),
                room.getRoomType(),
                room.getPasswordHash() != null,
                room.memberCount(),
                room.getExpiresAt()
            ))
            .toList();
    }

    public RoomSnapshotDto toSnapshot(Room room) {
        // Snapshot is what frontend needs to fully render one room.
        List<RoomMemberDto> members = room.members().stream()
            .map(member -> new RoomMemberDto(member.clientId(), member.nickname()))
            .collect(Collectors.toList());

        return new RoomSnapshotDto(
            room.getId(),
            room.getName(),
            room.getRoomType(),
            room.getExpiresAt(),
            members,
            room.messages()
        );
    }

    public void addMessage(Room room, ChatMessage message) {
        room.addMessage(message);
    }

    public List<Room> expiredPrivateRooms() {
        Instant now = Instant.now();
        return roomStore.all().stream()
            .filter(room -> room.getRoomType() == RoomType.PRIVATE)
            .filter(room -> room.isExpired(now))
            .toList();
    }

    public void removeRoom(String roomId) {
        roomStore.remove(roomId);
    }
}
