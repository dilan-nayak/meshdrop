# MeshDrop MVP Architecture Summary

## System Shape
- Browser frontend and Spring Boot backend run locally.
- Backend keeps all runtime state in memory.
- Clients discover rooms through a shared lobby feed.

## Real-time Channels
- STOMP over WebSocket:
- Session initialization
- Lobby updates
- Room join/leave/create
- Presence join/leave
- Room chat and snippet events

## Backend Domains
- `room`: room lifecycle, password checks, lobby summaries, snapshots
- `session`: temporary client identity per websocket session
- `chat`: chat/snippet message creation
- `websocket`: command handlers + topic publishing
- `scheduler`: periodic private-room expiry cleanup

## Frontend Domains
- `profile`: generated nickname and edits
- `lobby`: room list and create/join interactions
- `rooms`: app state for active room, snapshots, lobby data
- `chat`: room message timeline and inputs
- `presence`: members panel
- `layout`: page shell and panel composition

## Key Runtime Flows

### Session init
1. Client connects to `/ws`.
2. Client sends `/app/session/init` with nickname.
3. Backend creates ephemeral session and auto-joins global room.
4. Client receives initial lobby + room snapshot.

### Private room
1. Create room via `/app/room/create`.
2. Lobby receives `LOBBY_UPDATED`.
3. Join with `/app/room/join` and optional password.
4. Backend sends room snapshot and presence events.

## Expiry
- Private rooms have `expiresAt = createdAt + 1 hour`.
- Scheduler checks every 5 seconds, removes expired private rooms, and broadcasts room-expired and lobby updates.
- Global room has no expiry.
