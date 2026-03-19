package com.meshdrop.websocket;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class ClientRequests {
    private ClientRequests() {
    }

    // First handshake payload sent by frontend after websocket connect.
    public record InitRequest(
        @NotBlank @Size(max = 32) String nickname,
        @NotBlank @Size(max = 64) String bootstrapId,
        @NotBlank @Size(max = 64) String clientKey,
        @Size(max = 64) String preferredRoomId,
        @Size(max = 64) String preferredRoomPassword
    ) {
    }

    // Change temporary nickname for this session.
    public record UpdateNicknameRequest(
        @NotBlank @Size(max = 32) String nickname
    ) {
    }

    // Create a new private room (password optional).
    public record CreateRoomRequest(
        @NotBlank @Size(max = 48) String name,
        @Size(max = 64) String password
    ) {
    }

    // Join room by id (password required only for protected rooms).
    public record JoinRoomRequest(
        @NotBlank String roomId,
        @Size(max = 64) String password
    ) {
    }

    // Leave currently active room and go back to global.
    public record LeaveRoomRequest(
        @NotBlank String roomId
    ) {
    }

    // Send normal chat message.
    public record SendChatRequest(
        @NotBlank String roomId,
        @NotBlank @Size(max = 2000) String text
    ) {
    }

    // Send multiline quick text snippet.
    public record ShareSnippetRequest(
        @NotBlank String roomId,
        @NotBlank @Size(max = 10000) String text
    ) {
    }
}
