# MeshDrop Manual QA Checklist

## Setup
1. Start backend on `localhost:8080`.
2. Start frontend on `localhost:5173`.
3. Open at least two browser tabs (or browsers).

## Core Flows
1. Global room auto join:
- On load, user lands in global room with generated nickname.
2. Nickname edit:
- Change nickname and verify it is reflected in presence/chat.
3. Private room create:
- Create room with and without password and verify lobby card appears.
4. Private room join:
- Join open private room from second tab.
5. Password success/failure:
- Wrong password should show friendly error.
- Correct password should join successfully.
6. Real-time chat:
- Send messages in global and private room; verify immediate delivery and timestamps.
7. Text snippet sharing:
- Share multiline snippet and verify formatting in timeline.
8. Presence:
- Join/leave a room and verify member list updates.
9. Disconnect handling:
- Close a tab and verify user leaves presence list.

## Expiry
1. Create private room and verify countdown is shown.
2. After expiry window, verify:
- Room removed from lobby.
- Expiry message shown.
- Joining expired room fails gracefully.

## Reconnect
1. Stop backend and restart.
2. Verify frontend reconnects websocket.
3. Verify ephemeral state is reset (expected for MVP).
