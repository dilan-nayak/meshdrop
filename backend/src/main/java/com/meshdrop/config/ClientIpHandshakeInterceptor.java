package com.meshdrop.config;

import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.util.Map;

/**
 * Saves client IP into WebSocket session attributes.
 * This gives us a stable key for IP-based anti-flood checks later.
 */
@Component
public class ClientIpHandshakeInterceptor implements HandshakeInterceptor {

    @Override
    public boolean beforeHandshake(
        ServerHttpRequest request,
        org.springframework.http.server.ServerHttpResponse response,
        WebSocketHandler wsHandler,
        Map<String, Object> attributes
    ) {
        String ip = "unknown";
        if (request instanceof ServletServerHttpRequest servletRequest) {
            String forwarded = servletRequest.getServletRequest().getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                ip = forwarded.split(",")[0].trim();
            } else if (servletRequest.getServletRequest().getRemoteAddr() != null) {
                ip = servletRequest.getServletRequest().getRemoteAddr();
            }
        } else if (request.getRemoteAddress() != null) {
            ip = request.getRemoteAddress().getAddress().getHostAddress();
        }
        attributes.put("clientIp", ip);
        return true;
    }

    @Override
    public void afterHandshake(
        ServerHttpRequest request,
        org.springframework.http.server.ServerHttpResponse response,
        WebSocketHandler wsHandler,
        Exception exception
    ) {
        // Nothing to do after handshake.
    }
}

