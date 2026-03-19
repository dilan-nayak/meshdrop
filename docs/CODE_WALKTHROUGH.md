# MeshDrop Code Walkthrough (Simple English)

This document explains **every source file** in the project in easy words.

## Backend (`backend/src/main/java`)

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/MeshDropApplication.java`
- Main Spring Boot entry point.
- Starts the backend app.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/chat/dto/ChatMessage.java`
- Data model for one chat item.
- Used for both normal message and quick text snippet.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/chat/service/ChatService.java`
- Creates chat/snippet message objects with id, sender, and timestamp.
- Keeps message creation logic in one place.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/common/Passwords.java`
- Handles password hashing and password verification.
- Uses secure salted hashing for private room passwords.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/common/SafeText.java`
- Cleans user text input.
- Helps avoid bad payloads and keeps text processing consistent.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/config/ClientIpHandshakeInterceptor.java`
- Reads client IP during websocket handshake.
- Stores it in session attributes for rate-limiting/security checks.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/config/WebSocketConfig.java`
- Configures websocket endpoint (`/ws`), broker topics, and transport limits.
- Registers inbound security interceptor.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/room/dto/RoomMemberDto.java`
- Lightweight room member data for frontend payloads.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/room/dto/RoomSnapshotDto.java`
- Full room snapshot sent to client when joining/loading a room.
- Contains room info, members, and messages.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/room/dto/RoomSummaryDto.java`
- Lobby card data for each room.
- Contains member count, password flag, and expiry time.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/room/model/Room.java`
- Core in-memory room object.
- Stores room metadata, members, and chat history.
- Keeps chat history size bounded.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/room/model/RoomMember.java`
- In-memory model for one member in a room.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/room/model/RoomType.java`
- Enum for room type: global or private.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/room/service/RoomException.java`
- Domain exception for room-related errors.
- Carries error code and message sent to client.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/room/service/RoomService.java`
- Main room business logic.
- Creates rooms, checks passwords, joins/leaves users, builds snapshots, lists lobby rooms.
- Initializes global room on startup.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/room/store/RoomStore.java`
- In-memory room storage abstraction.
- Simple map-like operations for room objects.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/scheduler/RoomExpiryScheduler.java`
- Periodic cleanup for expired private rooms.
- Removes expired rooms and publishes lobby/expiry events.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/session/model/UserSession.java`
- In-memory data for one connected client session.
- Holds client id, nickname, websocket session id, and active room id.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/session/service/SessionService.java`
- Manages user sessions map.
- Register/find/remove sessions.
- Supports reconnect behavior with client key mapping.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/websocket/ClientRequests.java`
- All inbound websocket request payload classes.
- Validation annotations live here.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/websocket/PresenceLifecycleListener.java`
- Listens for websocket disconnect events.
- Removes user from room presence and pushes updates.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/websocket/RealtimeController.java`
- Main websocket command controller (`/app/...` routes).
- Handles init, nickname update, room create/join/leave, chat send, snippet share.
- Applies business-level rate limiting and error responses.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/websocket/RealtimeGateway.java`
- Outbound event sender helper.
- Sends messages to lobby topics, room topics, system topic, or client-specific topic.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/websocket/SocketEvent.java`
- Generic socket event envelope `{type, targetClientId, payload}`.
- Standard response shape used everywhere.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/websocket/security/DestinationGuardInterceptor.java`
- Security gate for inbound STOMP traffic.
- Blocks unauthorized subscriptions/sends.
- Checks room membership and own-client-topic access.
- Adds anti-flood controls using session/IP limits.

### `/Users/DilanN/projects/MeshDrop/backend/src/main/java/com/meshdrop/websocket/security/SessionRateLimiter.java`
- In-memory sliding-window style limiter.
- Used to protect backend from request floods.

## Backend Tests (`backend/src/test/java`)

### `/Users/DilanN/projects/MeshDrop/backend/src/test/java/com/meshdrop/common/PasswordsTest.java`
- Verifies password hash and verify behavior.

### `/Users/DilanN/projects/MeshDrop/backend/src/test/java/com/meshdrop/room/RoomServiceTest.java`
- Tests room creation/join/password/expiry style behavior in room service.

### `/Users/DilanN/projects/MeshDrop/backend/src/test/java/com/meshdrop/room/SessionServiceTest.java`
- Tests session registration/removal/reconnect mapping logic.

### `/Users/DilanN/projects/MeshDrop/backend/src/test/java/com/meshdrop/websocket/security/SessionRateLimiterTest.java`
- Tests limiter rules and edge timing behavior.

## Frontend (`frontend/src`)

### `/Users/DilanN/projects/MeshDrop/frontend/src/main.tsx`
- Frontend entry point.
- Mounts React app and theme.

### `/Users/DilanN/projects/MeshDrop/frontend/src/app/App.tsx`
- Main app orchestration component.
- Connects websocket client.
- Handles realtime events.
- Controls dialogs (nickname, create room, password join).
- Renders sidebar, chat panel, and members panel.

### `/Users/DilanN/projects/MeshDrop/frontend/src/app/AppErrorBoundary.tsx`
- Catches runtime UI errors.
- Shows fallback message instead of full crash.

### `/Users/DilanN/projects/MeshDrop/frontend/src/app/theme.ts`
- Defines light/dark theme tokens and component style overrides.

### `/Users/DilanN/projects/MeshDrop/frontend/src/features/chat/components/ChatPanel.tsx`
- Chat timeline + message input + snippet input.
- Handles send actions and message bubble rendering.

### `/Users/DilanN/projects/MeshDrop/frontend/src/features/layout/components/AppShell.tsx`
- Base page wrapper/background layout shell.

### `/Users/DilanN/projects/MeshDrop/frontend/src/features/lobby/components/RoomSidebar.tsx`
- Left sidebar: app title, nickname section, create room button, room list.
- Shows lock/unlock style for protected rooms.

### `/Users/DilanN/projects/MeshDrop/frontend/src/features/lobby/components/RoomSidebar.test.tsx`
- Basic UI test for room sidebar behavior.

### `/Users/DilanN/projects/MeshDrop/frontend/src/features/presence/components/MembersPanel.tsx`
- Right-side card that shows members in active room.

### `/Users/DilanN/projects/MeshDrop/frontend/src/features/profile/components/NicknameDialog.tsx`
- Edit nickname dialog.

### `/Users/DilanN/projects/MeshDrop/frontend/src/features/profile/state/profile.ts`
- Local storage helpers for nickname/client key persistence.

### `/Users/DilanN/projects/MeshDrop/frontend/src/features/rooms/state/useMeshStore.ts`
- Global Zustand store for UI state.
- Holds connection state, rooms lobby, active room, snapshots, snack messages.

### `/Users/DilanN/projects/MeshDrop/frontend/src/shared/config/env.ts`
- Reads and normalizes frontend runtime env values.
- Builds websocket URL config.

### `/Users/DilanN/projects/MeshDrop/frontend/src/shared/services/wsClient.ts`
- Wrapper around STOMP client.
- Handles connect/disconnect/subscribe/send and reconnect resubscriptions.

### `/Users/DilanN/projects/MeshDrop/frontend/src/shared/types/emoji-picker-element.d.ts`
- Type declaration for emoji picker web component package.

### `/Users/DilanN/projects/MeshDrop/frontend/src/shared/types/realtime.ts`
- Shared TypeScript event/data models used in app websocket flow.

### `/Users/DilanN/projects/MeshDrop/frontend/src/shared/utils/format.ts`
- Helper formatting functions (time/countdown/size style utilities).

### `/Users/DilanN/projects/MeshDrop/frontend/src/shared/utils/testSetup.ts`
- Test environment setup for frontend tests.

### `/Users/DilanN/projects/MeshDrop/frontend/src/vite-env.d.ts`
- Vite type support declarations.

## Docs Files

### `/Users/DilanN/projects/MeshDrop/docs/ARCHITECTURE.md`
- High-level architecture summary.

### `/Users/DilanN/projects/MeshDrop/docs/MANUAL_QA_CHECKLIST.md`
- Manual test checklist for key flows.

### `/Users/DilanN/projects/MeshDrop/README.md`
- Main project overview, setup, and known limitations.
