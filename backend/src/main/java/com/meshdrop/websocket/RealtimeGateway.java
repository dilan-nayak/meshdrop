package com.meshdrop.websocket;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessageType;
import org.springframework.stereotype.Component;

@Component
public class RealtimeGateway {
    private final SimpMessagingTemplate messagingTemplate;

    public RealtimeGateway(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void sendLobby(SocketEvent event) {
        messagingTemplate.convertAndSend("/topic/lobby", event);
    }

    public void sendRoom(String roomId, String channel, SocketEvent event) {
        // Room channels are like: /topic/rooms/{roomId}/chat or /presence
        messagingTemplate.convertAndSend("/topic/rooms/" + roomId + "/" + channel, event);
    }

    public void sendSystem(SocketEvent event) {
        messagingTemplate.convertAndSend("/topic/system", event);
    }

    public void sendClient(String clientId, SocketEvent event) {
        // Client-scoped topic. Access is protected by DestinationGuardInterceptor.
        messagingTemplate.convertAndSend("/topic/clients/" + clientId + "/events", event);
    }

    public void sendSessionInit(String sessionId, SocketEvent event) {
        sendToSessionQueue(sessionId, "/queue/init", event);
    }

    public void sendSessionEvent(String sessionId, SocketEvent event) {
        sendToSessionQueue(sessionId, "/queue/events", event);
    }

    private void sendToSessionQueue(String sessionId, String destination, SocketEvent event) {
        // Build headers that target one websocket session queue.
        SimpMessageHeaderAccessor headerAccessor = SimpMessageHeaderAccessor.create(SimpMessageType.MESSAGE);
        headerAccessor.setSessionId(sessionId);
        headerAccessor.setLeaveMutable(true);
        messagingTemplate.convertAndSendToUser(sessionId, destination, event, headerAccessor.getMessageHeaders());
    }
}
