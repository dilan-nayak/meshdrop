package com.meshdrop.session.model;

// Temporary identity stored for each connected websocket client.
public class UserSession {
    private final String sessionId;
    private final String clientId;
    private String nickname;
    private String roomId;

    public UserSession(String sessionId, String clientId, String nickname, String roomId) {
        this.sessionId = sessionId;
        this.clientId = clientId;
        this.nickname = nickname;
        this.roomId = roomId;
    }

    public String getSessionId() {
        return sessionId;
    }

    public String getClientId() {
        return clientId;
    }

    public String getNickname() {
        return nickname;
    }

    public void setNickname(String nickname) {
        this.nickname = nickname;
    }

    public String getRoomId() {
        return roomId;
    }

    public void setRoomId(String roomId) {
        this.roomId = roomId;
    }
}
