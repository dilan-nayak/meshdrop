// Shared realtime contract between backend events and frontend handlers.
export type RoomType = "GLOBAL" | "PRIVATE";

export type SocketEvent<T = unknown> = {
  type: string;
  targetClientId: string | null;
  payload: T;
};

export type RoomSummary = {
  id: string;
  name: string;
  type: RoomType;
  passwordProtected: boolean;
  memberCount: number;
  expiresAt: string | null;
};

export type RoomMember = {
  clientId: string;
  nickname: string;
};

export type ChatMessage = {
  id: string;
  roomId: string;
  senderClientId: string;
  senderNickname: string;
  text: string;
  messageType: "CHAT" | "SNIPPET";
  timestamp: string;
};

export type RoomSnapshot = {
  id: string;
  name: string;
  type: RoomType;
  expiresAt: string | null;
  members: RoomMember[];
  messages: ChatMessage[];
};

export type SessionInitializedPayload = {
  bootstrapId: string;
  clientId: string;
  nickname: string;
  activeRoomId: string;
  roomSnapshot: RoomSnapshot;
  lobby: RoomSummary[];
};

export type PresenceEvent = {
  roomId: string;
  clientId: string;
  nickname: string;
  timestamp: string;
};

export type ErrorPayload = {
  code: string;
  message: string;
};
