package com.meshdrop.chat.service;

import com.meshdrop.chat.dto.ChatMessage;
import com.meshdrop.session.model.UserSession;
import org.springframework.stereotype.Service;

@Service
public class ChatService {
    // Builds a normal chat message object.
    public ChatMessage createChat(String roomId, UserSession session, String text) {
        return ChatMessage.of(roomId, session.getClientId(), session.getNickname(), text.trim(), "CHAT");
    }

    // Builds a snippet message object (used for quick text share panel).
    public ChatMessage createSnippet(String roomId, UserSession session, String text) {
        return ChatMessage.of(roomId, session.getClientId(), session.getNickname(), text.trim(), "SNIPPET");
    }
}
