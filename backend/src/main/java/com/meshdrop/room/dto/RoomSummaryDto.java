package com.meshdrop.room.dto;

import com.meshdrop.room.model.RoomType;

import java.time.Instant;

// Lightweight room card data used in lobby list.
public record RoomSummaryDto(
    String id,
    String name,
    RoomType type,
    boolean passwordProtected,
    int memberCount,
    Instant expiresAt
) {
}
