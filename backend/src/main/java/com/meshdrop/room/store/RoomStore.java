package com.meshdrop.room.store;

import com.meshdrop.room.model.Room;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RoomStore {
    // Single in-memory source for room objects.
    // Services mutate the same Room instances stored here, which keeps the MVP simple
    // and avoids mapper/database overhead while the app is local-only.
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
