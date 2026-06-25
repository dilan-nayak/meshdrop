package com.meshdrop.config;

import com.meshdrop.websocket.security.DestinationGuardInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.WebSocketTransportRegistration;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    private final DestinationGuardInterceptor destinationGuardInterceptor;
    private final ClientIpHandshakeInterceptor clientIpHandshakeInterceptor;

    @Value("${meshdrop.websocket.allowed-origin-patterns:http://localhost:5173}")
    private String[] allowedOriginPatterns;
    @Value("${meshdrop.websocket.max-text-message-size-bytes:65536}")
    private Integer maxTextMessageSizeBytes;
    @Value("${meshdrop.websocket.send-buffer-size-bytes:1048576}")
    private Integer sendBufferSizeBytes;
    @Value("${meshdrop.websocket.send-time-limit-ms:15000}")
    private Integer sendTimeLimitMs;

    public WebSocketConfig(
        DestinationGuardInterceptor destinationGuardInterceptor,
        ClientIpHandshakeInterceptor clientIpHandshakeInterceptor
    ) {
        this.destinationGuardInterceptor = destinationGuardInterceptor;
        this.clientIpHandshakeInterceptor = clientIpHandshakeInterceptor;
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        // /topic is for shared broadcasts and /queue is for per-user private events.
        config.enableSimpleBroker("/topic", "/queue");
        config.setApplicationDestinationPrefixes("/app");
        config.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // Single websocket endpoint used by the frontend STOMP client.
        // Use origin patterns so local-network devices like phones can connect too.
        registry.addEndpoint("/ws")
            .setAllowedOriginPatterns(allowedOriginPatterns)
            .addInterceptors(clientIpHandshakeInterceptor);
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        // Intercepts SUBSCRIBE/SEND so unauthorized topic access is blocked.
        registration.interceptors(destinationGuardInterceptor);
    }

    @Override
    public void configureWebSocketTransport(WebSocketTransportRegistration registry) {
        // Transport limits protect server resources from very large websocket frames.
        registry
            .setMessageSizeLimit(maxTextMessageSizeBytes)
            .setSendBufferSizeLimit(sendBufferSizeBytes)
            .setSendTimeLimit(sendTimeLimitMs);
    }
}
