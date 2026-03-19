package com.meshdrop.room.service;

// Domain error with frontend-friendly error code.
public class RoomException extends RuntimeException {
    private final String code;

    public RoomException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
