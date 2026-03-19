package com.meshdrop.chat.dto;

import java.time.Instant;
import java.util.UUID;

/**
 * One message item shown in room chat.
 * messageType is "CHAT" for normal message and "SNIPPET" for quick text share.
 */
public record ChatMessage(
    String id,
    String roomId,
    String senderClientId,
    String senderNickname,
    String text,
    String messageType,
    Instant timestamp
) {
    // Factory helper so callers do not repeat id/timestamp creation.
    public static ChatMessage of(String roomId, String senderClientId, String senderNickname, String text, String messageType) {
        return new ChatMessage(
            UUID.randomUUID().toString(),
            roomId,
            senderClientId,
            senderNickname,
            text,
            messageType,
            Instant.now()
        );
    }
}
