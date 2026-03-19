package com.meshdrop.session.service;

import com.meshdrop.session.model.UserSession;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class SessionService {
    private final Map<String, UserSession> bySessionId = new ConcurrentHashMap<>();
    private final Map<String, String> sessionIdByClientId = new ConcurrentHashMap<>();
    private final Map<String, String> clientIdByClientKey = new ConcurrentHashMap<>();

    public UserSession register(String sessionId, String nickname, String clientKey) {
        // Same websocket session may re-send init. Update nickname and reuse it.
        UserSession existing = bySessionId.get(sessionId);
        if (existing != null) {
            existing.setNickname(nickname);
            return existing;
        }
        // clientKey lets browser keep same logical identity across refresh/reconnect.
        String clientId = clientIdByClientKey.computeIfAbsent(clientKey, key -> UUID.randomUUID().toString());
        UserSession session = new UserSession(sessionId, clientId, nickname, "global");
        bySessionId.put(sessionId, session);
        sessionIdByClientId.put(clientId, sessionId);
        return session;
    }

    public Optional<UserSession> findBySessionId(String sessionId) {
        return Optional.ofNullable(bySessionId.get(sessionId));
    }

    public Optional<UserSession> findByClientId(String clientId) {
        // First resolve current websocket session id from client id, then fetch full session.
        String sessionId = sessionIdByClientId.get(clientId);
        if (sessionId == null) {
            return Optional.empty();
        }
        return Optional.ofNullable(bySessionId.get(sessionId));
    }

    public Optional<UserSession> removeBySessionId(String sessionId) {
        UserSession removed = bySessionId.remove(sessionId);
        if (removed != null) {
            // Important reconnect safety:
            // remove(clientId, sessionId) only removes when mapping still points to this same session.
            // This prevents deleting a newer mapping created after quick reconnect.
            sessionIdByClientId.remove(removed.getClientId(), sessionId);
        }
        return Optional.ofNullable(removed);
    }
}
