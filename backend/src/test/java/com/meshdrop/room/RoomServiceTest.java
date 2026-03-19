package com.meshdrop.room;

import com.meshdrop.room.model.Room;
import com.meshdrop.room.model.RoomType;
import com.meshdrop.room.service.RoomException;
import com.meshdrop.room.service.RoomService;
import com.meshdrop.room.store.RoomStore;
import com.meshdrop.session.model.UserSession;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;

class RoomServiceTest {

    @Test
    void createsPrivateRoomAndAppearsInLobby() {
        RoomService roomService = new RoomService(new RoomStore(), 60);
        Room privateRoom = roomService.createPrivateRoom("Design Sync", null);

        assertEquals(RoomType.PRIVATE, privateRoom.getRoomType());
        assertTrue(roomService.listRooms().stream().anyMatch(r -> r.id().equals(privateRoom.getId())));
    }

    @Test
    void passwordProtectedJoinRequiresCorrectPassword() {
        RoomService roomService = new RoomService(new RoomStore(), 60);
        Room room = roomService.createPrivateRoom("Secret", "pass123");
        UserSession session = new UserSession("s1", "c1", "BlueTiger42", "global");

        assertThrows(RoomException.class, () -> roomService.joinRoom(room, session, "wrong"));
        roomService.joinRoom(room, session, "pass123");
        assertEquals(room.getId(), session.getRoomId());
    }

    @Test
    void expiredRoomIsReportedAndCleaned() {
        RoomStore store = new RoomStore();
        RoomService roomService = new RoomService(store, 0);
        Room room = roomService.createPrivateRoom("Quick", null);

        assertTrue(room.isExpired(Instant.now()));
        assertEquals(1, roomService.expiredPrivateRooms().size());
        roomService.removeRoom(room.getId());
        assertTrue(roomService.listRooms().stream().noneMatch(r -> r.id().equals(room.getId())));
    }
}
