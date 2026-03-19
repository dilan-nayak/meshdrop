package com.meshdrop.room.store;

import com.meshdrop.room.model.Room;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RoomStore {
    // In-memory room map for MVP (no database).
    private final Map<String, Room> roomsById = new ConcurrentHashMap<>();

    public void put(Room room) {
        roomsById.put(room.getId(), room);
    }

    public Optional<Room> findById(String roomId) {
        return Optional.ofNullable(roomsById.get(roomId));
    }

    public Collection<Room> all() {
        return roomsById.values();
    }

    public void remove(String roomId) {
        roomsById.remove(roomId);
    }
}
