import { create } from "zustand";
import type {
  ChatMessage,
  ErrorPayload,
  PresenceEvent,
  RoomSnapshot,
  RoomSummary,
  SessionInitializedPayload
} from "../../../shared/types/realtime";

type MeshState = {
  connected: boolean;
  initialized: boolean;
  clientId: string;
  nickname: string;
  activeRoomId: string;
  rooms: RoomSummary[];
  roomSnapshots: Record<string, RoomSnapshot>;
  snack: { message: string; severity: "error" | "success" | "info" } | null;
  setConnected: (connected: boolean) => void;
  setInitialized: (payload: SessionInitializedPayload) => void;
  setRoomSnapshot: (snapshot: RoomSnapshot) => void;
  setLobby: (rooms: RoomSummary[]) => void;
  setNicknameLocal: (nickname: string) => void;
  applyPresenceJoin: (event: PresenceEvent) => void;
  applyPresenceLeft: (event: PresenceEvent) => void;
  applyPresenceUpdated: (event: PresenceEvent) => void;
  addMessage: (message: ChatMessage) => void;
  setActiveRoom: (roomId: string) => void;
  setError: (error: ErrorPayload) => void;
  setInfo: (message: string) => void;
  clearSnack: () => void;
};

export const useMeshStore = create<MeshState>((set, get) => ({
  connected: false,
  initialized: false,
  clientId: "",
  nickname: "",
  activeRoomId: "global",
  rooms: [],
  roomSnapshots: {},
  snack: null,
  setConnected: (connected) => set({ connected }),
  setInitialized: (payload) =>
    set({
      initialized: true,
      clientId: payload.clientId,
      nickname: payload.nickname,
      activeRoomId: payload.activeRoomId,
      rooms: payload.lobby,
      // Start store with the active room snapshot returned by session init.
      roomSnapshots: { [payload.roomSnapshot.id]: payload.roomSnapshot }
    }),
  setRoomSnapshot: (snapshot) =>
    set((state) => ({
      roomSnapshots: { ...state.roomSnapshots, [snapshot.id]: snapshot },
      activeRoomId: snapshot.id
    })),
  setLobby: (rooms) => set({ rooms }),
  setNicknameLocal: (nickname) =>
    set((state) => {
      // Keep local UI immediately updated for my nickname in members + messages.
      const nextSnapshots: Record<string, RoomSnapshot> = {};
      for (const [roomId, room] of Object.entries(state.roomSnapshots)) {
        nextSnapshots[roomId] = {
          ...room,
          members: room.members.map((member) =>
            member.clientId === state.clientId ? { ...member, nickname } : member
          ),
          messages: room.messages.map((message) =>
            message.senderClientId === state.clientId ? { ...message, senderNickname: nickname } : message
          )
        };
      }
      return {
        nickname,
        roomSnapshots: nextSnapshots
      };
    }),
  applyPresenceJoin: (event) =>
    set((state) => {
      const room = state.roomSnapshots[event.roomId];
      if (!room) return state;
      const exists = room.members.some((member) => member.clientId === event.clientId);
      if (exists) return state;
      return {
        roomSnapshots: {
          ...state.roomSnapshots,
          [event.roomId]: {
            ...room,
            members: [...room.members, { clientId: event.clientId, nickname: event.nickname }]
          }
        }
      };
    }),
  applyPresenceLeft: (event) =>
    set((state) => {
      const room = state.roomSnapshots[event.roomId];
      if (!room) return state;
      return {
        roomSnapshots: {
          ...state.roomSnapshots,
          [event.roomId]: {
            ...room,
            members: room.members.filter((member) => member.clientId !== event.clientId)
          }
        }        
      };
    }),
  applyPresenceUpdated: (event) =>
    set((state) => {
      const room = state.roomSnapshots[event.roomId];
      if (!room) return state;
      return {
        roomSnapshots: {
          ...state.roomSnapshots,
          [event.roomId]: {
            ...room,
            members: room.members.map((member) =>
              member.clientId === event.clientId ? { ...member, nickname: event.nickname } : member
            ),
            messages: room.messages.map((message) =>
              message.senderClientId === event.clientId ? { ...message, senderNickname: event.nickname } : message
            )
          }
        }
      };
    }),
  addMessage: (message) =>
    set((state) => {
      const room = state.roomSnapshots[message.roomId];
      if (!room) return state;
      // Append message to in-memory room timeline shown in chat panel.
      return {
        roomSnapshots: {
          ...state.roomSnapshots,
          [message.roomId]: { ...room, messages: [...room.messages, message] }
        }
      };
    }),
  setActiveRoom: (roomId) => set({ activeRoomId: roomId }),
  setError: (error) => set({ snack: { message: error.message, severity: "error" } }),
  setInfo: (message) => set({ snack: { message, severity: "info" } }),
  clearSnack: () => set({ snack: null })
}));
