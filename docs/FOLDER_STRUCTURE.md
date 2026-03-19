# MeshDrop Folder Structure + Architecture

## High-Level Architecture

MeshDrop uses a **feature/domain-first structure**:
- Backend is split by business domain (`room`, `session`, `chat`, `websocket`, `scheduler`).
- Frontend is split by UI/domain feature (`lobby`, `chat`, `presence`, `rooms`, `profile`, `layout`).
- Communication is real-time with **WebSocket (STOMP)**.
- Data is in-memory only (no database).

## Root Structure

```text
/Users/DilanN/projects/MeshDrop
├── backend/
├── frontend/
├── docs/
└── README.md
```

## Backend Structure

```text
backend/src/main/java/com/meshdrop
├── MeshDropApplication.java
├── chat/
│   ├── dto/ChatMessage.java
│   └── service/ChatService.java
├── common/
│   ├── Passwords.java
│   └── SafeText.java
├── config/
│   ├── ClientIpHandshakeInterceptor.java
│   └── WebSocketConfig.java
├── room/
│   ├── dto/
│   │   ├── RoomMemberDto.java
│   │   ├── RoomSnapshotDto.java
│   │   └── RoomSummaryDto.java
│   ├── model/
│   │   ├── Room.java
│   │   ├── RoomMember.java
│   │   └── RoomType.java
│   ├── service/
│   │   ├── RoomException.java
│   │   └── RoomService.java
│   └── store/RoomStore.java
├── scheduler/RoomExpiryScheduler.java
├── session/
│   ├── model/UserSession.java
│   └── service/SessionService.java
└── websocket/
    ├── ClientRequests.java
    ├── PresenceLifecycleListener.java
    ├── RealtimeController.java
    ├── RealtimeGateway.java
    ├── SocketEvent.java
    └── security/
        ├── DestinationGuardInterceptor.java
        └── SessionRateLimiter.java
```

### Backend Design Notes
- `RealtimeController` is the command entry point for `/app/...` websocket actions.
- `RoomService` owns room lifecycle and room rules.
- `SessionService` owns session identity and reconnect mapping.
- `RealtimeGateway` is a single place for outbound event routing.
- `DestinationGuardInterceptor` is an important security layer before controller logic.

## Frontend Structure

```text
frontend/src
├── app/
│   ├── App.tsx
│   ├── AppErrorBoundary.tsx
│   └── theme.ts
├── features/
│   ├── chat/components/ChatPanel.tsx
│   ├── layout/components/AppShell.tsx
│   ├── lobby/components/
│   │   ├── RoomSidebar.tsx
│   │   └── RoomSidebar.test.tsx
│   ├── presence/components/MembersPanel.tsx
│   ├── profile/
│   │   ├── components/NicknameDialog.tsx
│   │   └── state/profile.ts
│   └── rooms/state/useMeshStore.ts
├── shared/
│   ├── config/env.ts
│   ├── services/wsClient.ts
│   ├── types/
│   │   ├── emoji-picker-element.d.ts
│   │   └── realtime.ts
│   └── utils/
│       ├── format.ts
│       └── testSetup.ts
├── main.tsx
└── vite-env.d.ts
```

### Frontend Design Notes
- `App.tsx` coordinates websocket events and page composition.
- `useMeshStore.ts` is the single shared state store.
- Feature components are focused and small (sidebar, chat, members, dialogs).
- `wsClient.ts` isolates STOMP connection logic from UI code.

## Runtime Flow (Simple)

1. Frontend connects websocket (`/ws`).
2. Frontend sends session init (`/app/session/init`).
3. Backend creates/recovers session and joins a room.
4. Backend emits room snapshot + lobby data.
5. Users chat, share snippets, create/join private rooms in real time.
6. Scheduler removes expired private rooms and pushes updates.

## Why This Structure Is Good

- Easy to find code by feature/domain.
- Easier testing and future extension.
- Less chance of one giant god-controller/service file.
- Clear separation:
  - domain logic (`room`, `session`, `chat`)
  - transport logic (`websocket`)
  - UI rendering (`features/*`)
  - state (`useMeshStore`)
