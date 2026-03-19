# MeshDrop Frontend

React + TypeScript + Vite client for MeshDrop.

## Features
- Polished responsive layout with sidebar/chat/right panels
- Temporary nickname editing (no auth)
- Global + private room navigation
- Password-protected private room join flow
- Real-time chat + quick snippet sharing
- File offer list and receiver-triggered download
- Drag-and-drop + file picker offer support
- WebRTC DataChannel file transfer progress states

## Run
```bash
npm install --registry=https://registry.npmjs.org
npm run dev
```

## Build and Test
```bash
npm run build
npm test
```

## Environment
- `VITE_WS_URL` (optional): default `ws://localhost:8080/ws`
