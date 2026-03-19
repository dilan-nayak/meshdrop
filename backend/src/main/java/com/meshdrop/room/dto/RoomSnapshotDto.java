package com.meshdrop.room.dto;

import com.meshdrop.chat.dto.ChatMessage;
import com.meshdrop.room.model.RoomType;

import java.time.Instant;
import java.util.List;

// Full room payload sent when user enters a room.
public record RoomSnapshotDto(
    String id,
    String name,
    RoomType type,
    Instant expiresAt,
    List<RoomMemberDto> members,
    List<ChatMessage> messages
) {
}
