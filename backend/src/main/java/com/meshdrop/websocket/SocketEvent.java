package com.meshdrop.websocket;

// Common websocket event envelope used by server -> client messages.
public record SocketEvent(
    String type,
    String targetClientId,
    Object payload
) {
    // Event for everyone subscribed to destination.
    public static SocketEvent broadcast(String type, Object payload) {
        return new SocketEvent(type, null, payload);
    }

    // Event intended for a single client id.
    public static SocketEvent direct(String type, String targetClientId, Object payload) {
        return new SocketEvent(type, targetClientId, payload);
    }
}
