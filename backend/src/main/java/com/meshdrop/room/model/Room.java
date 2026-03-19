package com.meshdrop.room.model;

import com.meshdrop.chat.dto.ChatMessage;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class Room {
    // We keep only recent history in memory so memory usage stays bounded.
    private static final int CHAT_HISTORY_LIMIT = 300;

    private final String id;
    private final String name;
    private final RoomType roomType;
    private final String passwordHash;
    private final Instant createdAt;
    private final Instant expiresAt;
    private final Map<String, RoomMember> membersByClientId = new ConcurrentHashMap<>();
    private final List<ChatMessage> messages = new ArrayList<>();

    public Room(String id, String name, RoomType roomType, String passwordHash, Instant createdAt, Instant expiresAt) {
        this.id = id;
        this.name = name;
        this.roomType = roomType;
        this.passwordHash = passwordHash;
        this.createdAt = createdAt;
        this.expiresAt = expiresAt;
    }

    public String getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public RoomType getRoomType() {
        return roomType;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public boolean isExpired(Instant now) {
        return expiresAt != null && !expiresAt.isAfter(now);
    }

    // Insert or update member by client id.
    public void upsertMember(RoomMember member) {
        membersByClientId.put(member.clientId(), member);
    }

    public void removeMember(String clientId) {
        membersByClientId.remove(clientId);
    }

    public List<RoomMember> members() {
        return List.copyOf(membersByClientId.values());
    }

    public int memberCount() {
        return membersByClientId.size();
    }

    public boolean hasMember(String clientId) {
        return membersByClientId.containsKey(clientId);
    }

    // Synchronized because multiple websocket requests can write at the same time.
    public synchronized void addMessage(ChatMessage message) {
        messages.add(message);
        if (messages.size() > CHAT_HISTORY_LIMIT) {
            // Drop oldest message first (simple FIFO trim).
            messages.remove(0);
        }
    }

    public synchronized List<ChatMessage> messages() {
        return List.copyOf(messages);
    }
}
