# MeshDrop Backend

Spring Boot WebSocket backend for MeshDrop.

## Features
- Global room bootstrap
- Private room create/join/leave with optional password
- In-memory room/session/presence state
- Real-time chat + snippet messages
- File offer metadata announcements
- WebRTC signaling relay (offer/answer/ICE + download request)
- Private room expiry scheduler (1 hour default)

## Run
```bash
mvn spring-boot:run
```

## Test
```bash
mvn test
```

## Key Packages
- `com.meshdrop.room`: room model/store/service and DTOs
- `com.meshdrop.session`: ephemeral user session tracking
- `com.meshdrop.chat`: chat message creation
- `com.meshdrop.filetransfer`: file metadata validation
- `com.meshdrop.websocket`: STOMP handlers, event gateway, lifecycle listeners
- `com.meshdrop.scheduler`: expired room cleanup
