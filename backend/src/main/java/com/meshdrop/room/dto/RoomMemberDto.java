package com.meshdrop.room.dto;

// Member data sent to frontend room snapshot.
public record RoomMemberDto(
    String clientId,
    String nickname
) {
}
