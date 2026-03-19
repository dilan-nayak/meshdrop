# MeshDrop

MeshDrop is a browser-only local sharing MVP for users on the same Wi-Fi/hotspot/LAN. It provides a global room, temporary nicknames, private room lobby, password-protected room joins, real-time chat, and quick text sharing.

## Tech Stack
- Frontend: React + Vite + TypeScript + MUI + Zustand + STOMP
- Backend: Java 21 + Spring Boot + Spring WebSocket (STOMP) + in-memory state
- Real-time transport:
- WebSocket/STOMP for lobby, presence, chat, and room events

## Architecture Summary
- `backend/` uses feature-based packages (`room`, `session`, `chat`, `scheduler`, `websocket`).
- `frontend/` uses feature-based modules (`lobby`, `rooms`, `chat`, `presence`, `profile`, `layout`).
- Private room state, chat history, and membership are in-memory only.
- Private rooms expire 1 hour after creation and are removed by scheduler cleanup.

Detailed architecture: [docs/ARCHITECTURE.md](/Users/DilanN/projects/MeshDrop/docs/ARCHITECTURE.md)
Folder structure guide: [docs/FOLDER_STRUCTURE.md](/Users/DilanN/projects/MeshDrop/docs/FOLDER_STRUCTURE.md)
File-by-file code guide: [docs/CODE_WALKTHROUGH.md](/Users/DilanN/projects/MeshDrop/docs/CODE_WALKTHROUGH.md)

## Why WebSocket
- WebSocket provides low-latency shared state and event fan-out for all room participants.
- It is sufficient for chat, room presence, and lobby updates in this MVP.

## Local Discovery Model (Browser-Only MVP)
- MeshDrop does app-level discovery through the server-managed lobby.
- Users on the same local network open the website and see active rooms.
- No OS-level LAN discovery, no native network scanning.

## Run Locally

### Prerequisites
- Java 21+
- Maven 3.9+
- Node 20+
- npm 10+

### 1) Start Backend
```bash
cd backend
mvn spring-boot:run
```

Backend runs on `http://localhost:8080` with WebSocket endpoint `ws://localhost:8080/ws`.

### 2) Start Frontend
```bash
cd frontend
npm install --registry=https://registry.npmjs.org
npm run dev
```

Frontend runs on `http://localhost:5173`.

If needed, set `VITE_WS_URL` (default is `ws://localhost:8080/ws`).

## Tests
- Backend:
```bash
cd backend
mvn test
```
- Frontend:
```bash
cd frontend
npm test
```

## Room Expiry Behavior
- Global room never expires.
- Private rooms expire exactly 1 hour from creation.
- Countdown is shown in room/lobby UI.
- On expiry:
- Room is removed from lobby.
- Clients receive expiry notification.
- In-memory room data is cleared.

## Security and Abuse Controls (MVP)
- Strict WebSocket origin allowlist (`meshdrop.websocket.allowed-origins`).
- WebSocket transport limits for message size, send buffer, and send time.
- Inbound STOMP guard blocks unauthorized subscriptions and sends.
- Server-side rate limiting per WebSocket session and action:
- Session init, nickname updates, room create/join/leave, and chat/snippet sends.
- Additional IP-based throttling on STOMP subscribe/send to reduce multi-session flood abuse.
- Defensive validation/sanitization of inbound text and metadata.
- Private per-user event delivery via `/user/queue/events` (no predictable public client topic).
- Room membership checks before chat and snippet actions.
- Private room passwords use salted PBKDF2 hashing (not plain SHA-256).

Current limitation: this MVP still has no auth, captcha, WAF, or distributed rate-limiting store. For internet-facing deployment, add edge protections (reverse proxy rate-limit, auth, captcha/challenge, and centralized abuse controls).

## Manual QA
Manual checklist: [docs/MANUAL_QA_CHECKLIST.md](/Users/DilanN/projects/MeshDrop/docs/MANUAL_QA_CHECKLIST.md)

## MVP Tradeoffs and Known Limitations
- Same server in-memory only.
- Server restart clears private rooms and chat state.
- No persistence/database.
- No encryption/E2EE.
- No file sharing in current build (will be added later).
- Browser-based discovery via lobby only.
- STUN/TURN is not configured in MVP, so WebRTC is expected to work in same-network scenarios.
