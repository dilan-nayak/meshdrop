package com.meshdrop.room.model;

// Internal in-memory member model for a room.
public record RoomMember(
    String clientId,
    String sessionId,
    String nickname
) {
}
