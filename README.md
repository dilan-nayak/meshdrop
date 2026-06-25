# MeshDrop

MeshDrop is a browser-only local sharing MVP for people on the same Wi-Fi, hotspot, or LAN. It gives users a global room, temporary nicknames, private rooms, password-protected joins, real-time room chat, and clipboard-style quick text sharing.

## Tech Stack
- Frontend: React + Vite + TypeScript + MUI + Zustand + STOMP
- Backend: Java 21 + Spring Boot + Spring WebSocket (STOMP) + in-memory state
- Real-time transport:
- WebSocket/STOMP for lobby, presence, chat, and room events

## Architecture Summary
- `backend/` uses feature-based packages such as `room`, `session`, `chat`, `scheduler`, and `websocket`.
- `frontend/` uses feature-based modules such as `lobby`, `rooms`, `chat`, `presence`, `profile`, and `layout`.
- Room state, chat history, and presence live only in server memory for this MVP.
- Private rooms expire 1 hour after creation and are removed by the scheduler.

Detailed architecture: [docs/ARCHITECTURE.md](/Users/DilanN/projects/MeshDrop/docs/ARCHITECTURE.md)

Folder structure guide: [docs/FOLDER_STRUCTURE.md](/Users/DilanN/projects/MeshDrop/docs/FOLDER_STRUCTURE.md)

File-by-file code guide: [docs/CODE_WALKTHROUGH.md](/Users/DilanN/projects/MeshDrop/docs/CODE_WALKTHROUGH.md)

## Why WebSocket
- WebSocket gives low-latency shared state and event fan-out for all room participants.
- It is enough for chat, lobby updates, room switching, and presence in this MVP.

## Local Discovery Model
- MeshDrop uses app-level discovery through the lobby maintained by the server.
- Users on the same local network open the site and see the same active rooms.
- There is no OS-level LAN discovery, Bonjour, or native peer scan.

## Run Locally

### Prerequisites
- Java 21+
- Maven 3.9+
- Node 20+
- npm 10+

### 1. Start Backend
```bash
cd backend
mvn spring-boot:run
```

Backend runs on `http://localhost:8080`.

### 2. Start Frontend
```bash
cd frontend
npm install --registry=https://registry.npmjs.org
npm run dev -- --host 0.0.0.0 --port 5173
```

Frontend runs on `http://localhost:5173`.

### 3. How Frontend Reaches Backend
- The frontend uses `/ws` as its default WebSocket URL.
- In local development, Vite proxies `/ws` to the Spring backend on port `8080`.
- This means phones and other devices on the same Wi-Fi usually only need the frontend URL on port `5173`.

If you need a custom setup, you can still provide `VITE_WS_URL`, but the default setup should work without extra env configuration.

### Same Wi-Fi Testing
- Find your Mac's LAN IP address.
- Open `http://<your-lan-ip>:5173/` on every device connected to the same Wi-Fi.
- You do not need to open `:8080` directly on the phone browser for normal app usage.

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
- Private rooms expire exactly 1 hour after creation.
- Countdown is shown in the UI.
- On expiry:
- Room is removed from the lobby.
- Clients receive an expiry notification.
- In-memory room data is cleared.

## Security and Abuse Controls (MVP)
- Strict WebSocket origin pattern allowlist (`meshdrop.websocket.allowed-origin-patterns`).
- WebSocket transport limits for message size, send buffer, and send time.
- Inbound STOMP guard blocks unauthorized subscriptions and sends.
- Server-side rate limiting per WebSocket session and action:
- Session init, nickname updates, room create/join/leave, and chat/snippet sends.
- Additional IP-based throttling on STOMP subscribe/send to reduce multi-session flood abuse.
- Defensive validation and normalization of inbound text.
- Client-scoped event delivery so one client does not receive another client's room bootstrap payload.
- Room membership checks before chat and snippet actions.
- Private room passwords use salted PBKDF2 hashing.

Current limitation: this MVP still has no authentication, CAPTCHA, WAF, or distributed rate-limit store. For serious internet-facing deployment, add an edge proxy, auth, centralized abuse controls, and better operational monitoring.

## Manual QA
Manual checklist: [docs/MANUAL_QA_CHECKLIST.md](/Users/DilanN/projects/MeshDrop/docs/MANUAL_QA_CHECKLIST.md)

## MVP Tradeoffs and Known Limitations
- Same server in-memory only.
- Server restart clears private rooms and chat state.
- No persistence or database.
- No end-to-end encryption.
- No file sharing in the current build.
- Browser-based discovery via lobby only.
