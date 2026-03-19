package com.meshdrop.room;

import com.meshdrop.session.model.UserSession;
import com.meshdrop.session.service.SessionService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class SessionServiceTest {

    @Test
    void registersAndRemovesSession() {
        SessionService sessionService = new SessionService();
        UserSession session = sessionService.register("ws-1", "BlueTiger42", "tab-1");

        assertNotNull(session.getClientId());
        assertTrue(sessionService.findBySessionId("ws-1").isPresent());

        sessionService.removeBySessionId("ws-1");
        assertTrue(sessionService.findBySessionId("ws-1").isEmpty());
        assertTrue(sessionService.findByClientId(session.getClientId()).isEmpty());
    }
}
