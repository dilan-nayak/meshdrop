import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Snackbar,
  Stack,
  TextField,
  Typography
} from "@mui/material";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChatPanel } from "../features/chat/components/ChatPanel";
import { AppShell } from "../features/layout/components/AppShell";
import { RoomSidebar } from "../features/lobby/components/RoomSidebar";
import { MembersPanel } from "../features/presence/components/MembersPanel";
import { NicknameDialog } from "../features/profile/components/NicknameDialog";
import { loadClientKey, loadNickname, saveNickname } from "../features/profile/state/profile";
import { useMeshStore } from "../features/rooms/state/useMeshStore";
import { wsClient } from "../shared/services/wsClient";
import type {
  ErrorPayload,
  SessionInitializedPayload,
  SocketEvent
} from "../shared/types/realtime";
import { formatCountdown } from "../shared/utils/format";

const roomChannels = ["chat", "presence"] as const;
const ACTIVE_ROOM_KEY = "meshdrop.active-room-id";
const ROOM_PASSWORDS_KEY = "meshdrop.room-passwords";

type Props = {
  themeMode: "light" | "dark";
  onToggleTheme: () => void;
};

function loadLastActiveRoomId(): string | null {
  try {
    return sessionStorage.getItem(ACTIVE_ROOM_KEY);
  } catch {
    return null;
  }
}

function saveLastActiveRoomId(roomId: string): void {
  try {
    sessionStorage.setItem(ACTIVE_ROOM_KEY, roomId);
  } catch {
    // Ignore session storage failures for MVP.
  }
}

function loadRoomPasswords(): Record<string, string> {
  try {
    const raw = sessionStorage.getItem(ROOM_PASSWORDS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveRoomPassword(roomId: string, password: string): void {
  const current = loadRoomPasswords();
  current[roomId] = password;
  try {
    sessionStorage.setItem(ROOM_PASSWORDS_KEY, JSON.stringify(current));
  } catch {
    // Ignore session storage failures for MVP.
  }
}

function removeRoomPassword(roomId: string): void {
  const current = loadRoomPasswords();
  if (!current[roomId]) return;
  delete current[roomId];
  try {
    sessionStorage.setItem(ROOM_PASSWORDS_KEY, JSON.stringify(current));
  } catch {
    // Ignore session storage failures for MVP.
  }
}

export function App({ themeMode, onToggleTheme }: Props) {
  const [nicknameDialogOpen, setNicknameDialogOpen] = useState(false);
  const [createRoomOpen, setCreateRoomOpen] = useState(false);
  const [joinPasswordOpen, setJoinPasswordOpen] = useState(false);
  const [pendingRoomId, setPendingRoomId] = useState("");
  const [joinPassword, setJoinPassword] = useState("");
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomPassword, setNewRoomPassword] = useState("");

  const subscriptions = useRef(new Set<string>());
  const lastJoinAttemptRoomIdRef = useRef<string | null>(null);
  const pendingPasswordCommitRef = useRef<{ roomId: string; password: string } | null>(null);
  const lastInitSentAtRef = useRef(0);
  const initAttemptCountRef = useRef(0);
  const autoRestoreTriedRef = useRef(false);
  const lastAutoJoinRef = useRef<{ roomId: string; at: number } | null>(null);
  const lastRateLimitToastAtRef = useRef(0);
  const bootstrapIdRef = useRef((globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).toString());
  const clientKeyRef = useRef(loadClientKey());
  const fallbackNickname = useMemo(() => loadNickname(), []);
  const state = useMeshStore();
  const activeRoom = state.roomSnapshots[state.activeRoomId];
  const initPayload = useMemo(
    () => ({
      // nickname/clientKey/bootstrapId let backend restore the right user session safely.
      nickname: fallbackNickname,
      bootstrapId: bootstrapIdRef.current,
      clientKey: clientKeyRef.current,
      // We send preferred room so page refresh can come back to the same room.
      preferredRoomId: loadLastActiveRoomId(),
      preferredRoomPassword: (() => {
        const roomId = loadLastActiveRoomId();
        if (!roomId) return null;
        return loadRoomPasswords()[roomId] ?? null;
      })()
    }),
    [fallbackNickname]
  );

  const sendInit = () => {
    const now = Date.now();
    // Prevent very fast repeated init requests.
    if (now - lastInitSentAtRef.current < 1200) return;
    if (initAttemptCountRef.current >= 8) return;
    wsClient.send("/app/session/init", initPayload);
    lastInitSentAtRef.current = now;
    initAttemptCountRef.current += 1;
  };

  const ensureRoomSubscriptions = (roomId: string) => {
    // Subscribe once per room channel and remember it for reconnect.
    roomChannels.forEach((channel) => {
      const destination = `/topic/rooms/${roomId}/${channel}`;
      if (subscriptions.current.has(destination)) return;
      wsClient.subscribe(destination);
      subscriptions.current.add(destination);
    });
  };

  useEffect(() => {
    const unsubscribeEvents = wsClient.onEvent((event: SocketEvent) => {
      try {
        // Ignore client-targeted events that belong to another user.
        const clientId = useMeshStore.getState().clientId;
        if (event.targetClientId && clientId && event.targetClientId !== clientId) return;

        switch (event.type) {
          case "SESSION_INITIALIZED": {
            const payload = event.payload as SessionInitializedPayload;
            // bootstrapId protects against accepting init meant for a different tab.
            if (payload.bootstrapId !== bootstrapIdRef.current) {
              break;
            }
            initAttemptCountRef.current = 0;
            autoRestoreTriedRef.current = false;
            useMeshStore.getState().setInitialized(payload);
            const clientEventsDestination = `/topic/clients/${payload.clientId}/events`;
            if (!subscriptions.current.has(clientEventsDestination)) {
              wsClient.subscribe(clientEventsDestination);
              subscriptions.current.add(clientEventsDestination);
            }
            ensureRoomSubscriptions(payload.activeRoomId);
            break;
          }
          case "LOBBY_UPDATED":
            useMeshStore.getState().setLobby(event.payload as SessionInitializedPayload["lobby"]);
            break;
          case "ROOM_SNAPSHOT":
          case "ROOM_CREATED":
            {
              // Same payload shape for fresh join and new room create.
              const snapshot = event.payload as SessionInitializedPayload["roomSnapshot"];
              useMeshStore.getState().setRoomSnapshot(snapshot);
              ensureRoomSubscriptions(snapshot.id);
              saveLastActiveRoomId(snapshot.id);
              if (pendingPasswordCommitRef.current?.roomId === snapshot.id) {
                // Save password only after backend confirms room join success.
                saveRoomPassword(snapshot.id, pendingPasswordCommitRef.current.password);
                pendingPasswordCommitRef.current = null;
              }
            }
            break;
          case "PRESENCE_JOINED":
            useMeshStore.getState().applyPresenceJoin(event.payload as { roomId: string; clientId: string; nickname: string; timestamp: string });
            break;
          case "PRESENCE_LEFT":
            useMeshStore.getState().applyPresenceLeft(event.payload as { roomId: string; clientId: string; nickname: string; timestamp: string });
            break;
          case "PRESENCE_UPDATED":
            useMeshStore.getState().applyPresenceUpdated(event.payload as { roomId: string; clientId: string; nickname: string; timestamp: string });
            break;
          case "NICKNAME_UPDATED":
            useMeshStore.getState().setNicknameLocal((event.payload as { nickname: string }).nickname);
            break;
          case "CHAT_MESSAGE":
            useMeshStore.getState().addMessage(event.payload as SessionInitializedPayload["roomSnapshot"]["messages"][number]);
            break;
          case "ROOM_EXPIRED": {
            const payload = event.payload as { roomId: string };
            useMeshStore.getState().setInfo("A private room expired.");
            if (useMeshStore.getState().activeRoomId === payload.roomId) {
              // If active room expired, move user back to global.
              wsClient.send("/app/room/join", { roomId: "global", password: "" });
            }
            break;
          }
          case "ERROR":
            {
              const errorPayload = event.payload as ErrorPayload;
              if (errorPayload.code === "RATE_LIMITED") {
                const now = Date.now();
                if (now - lastRateLimitToastAtRef.current < 6000) {
                  break;
                }
                lastRateLimitToastAtRef.current = now;
              }
              if (errorPayload.code === "PASSWORD_INCORRECT" && lastJoinAttemptRoomIdRef.current) {
                // Drop cached password if backend says it is wrong now.
                removeRoomPassword(lastJoinAttemptRoomIdRef.current);
                pendingPasswordCommitRef.current = null;
              }
              useMeshStore.getState().setError(errorPayload);
            }
            break;
          default:
            break;
        }
      } catch (error) {
        console.error("Realtime event handling error", error, event);
        useMeshStore.getState().setError({
          code: "CLIENT_RUNTIME_ERROR",
          message: "Client hit an event handling error. Please refresh."
        });
      }
    });

    wsClient.connect(
      () => {
        useMeshStore.getState().setConnected(true);
        if (!subscriptions.current.has("/topic/system")) {
          wsClient.subscribe("/topic/system");
          subscriptions.current.add("/topic/system");
        }
        if (!subscriptions.current.has("/topic/lobby")) {
          wsClient.subscribe("/topic/lobby");
          subscriptions.current.add("/topic/lobby");
        }
        // Important order:
        // do not subscribe room topics before /app/session/init completes.
        // backend security guard allows room topic subscribe only after session is initialized.
        sendInit();
      },
      () => useMeshStore.getState().setConnected(false)
    );

    return () => {
      unsubscribeEvents();
      wsClient.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!state.connected || state.initialized) return;
    // Retry init while socket is connected but app has not received SESSION_INITIALIZED yet.
    sendInit();
    const timer = setInterval(() => {
      if (!useMeshStore.getState().initialized) {
        sendInit();
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [state.connected, state.initialized, initPayload]);

  useEffect(() => {
    if (!state.initialized) return;
    if (autoRestoreTriedRef.current) return;
    autoRestoreTriedRef.current = true;
    const desiredRoomId = loadLastActiveRoomId();
    if (desiredRoomId && state.rooms.some((room) => room.id === desiredRoomId)) {
      const desiredRoom = state.rooms.find((room) => room.id === desiredRoomId)!;
      if (desiredRoom.id === state.activeRoomId) return;
      if (desiredRoom.passwordProtected) {
        const cachedPassword = loadRoomPasswords()[desiredRoomId];
        if (cachedPassword) {
          const last = lastAutoJoinRef.current;
          if (last?.roomId === desiredRoomId && Date.now() - last.at < 5000) return;
          lastJoinAttemptRoomIdRef.current = desiredRoomId;
          lastAutoJoinRef.current = { roomId: desiredRoomId, at: Date.now() };
          wsClient.send("/app/room/join", { roomId: desiredRoomId, password: cachedPassword });
          return;
        }
      } else if (desiredRoomId !== "global") {
        const last = lastAutoJoinRef.current;
        if (last?.roomId === desiredRoomId && Date.now() - last.at < 5000) return;
        lastJoinAttemptRoomIdRef.current = desiredRoomId;
        lastAutoJoinRef.current = { roomId: desiredRoomId, at: Date.now() };
        wsClient.send("/app/room/join", { roomId: desiredRoomId, password: "" });
        return;
      }
    }

    if (!activeRoom) {
      // Safety fallback: if no active room, join global.
      const hasGlobal = state.rooms.some((room) => room.id === "global");
      if (hasGlobal) {
        lastJoinAttemptRoomIdRef.current = "global";
        wsClient.send("/app/room/join", { roomId: "global", password: "" });
      }
    }
  }, [state.initialized, activeRoom, state.rooms]);

  const roomTitleMeta = useMemo(() => {
    if (!activeRoom) return "No room selected";
    if (activeRoom.type === "GLOBAL") return "Global room";
    return `Expires in ${formatCountdown(activeRoom.expiresAt)}`;
  }, [activeRoom]);

  return (
    <AppShell>
      <Box
        sx={{
          minHeight: "95vh",
          display: "flex",
          gap: 2,
          flexDirection: { xs: "column", md: "row" }
        }}
      >
        <Box sx={{ width: { xs: "100%", md: "28%" } }}>
          <RoomSidebar
            themeMode={themeMode}
            nickname={state.nickname || fallbackNickname}
            activeRoomId={state.activeRoomId}
            rooms={state.rooms}
            unlockedRoomIds={Object.keys(loadRoomPasswords())}
            onSelectRoom={(room) => {
              if (room.passwordProtected) {
                const cachedPassword = loadRoomPasswords()[room.id];
                if (cachedPassword) {
                  // Password already known for this browser session, auto-join.
                  lastJoinAttemptRoomIdRef.current = room.id;
                  wsClient.send("/app/room/join", { roomId: room.id, password: cachedPassword });
                  return;
                }
                // Prompt password only when not cached.
                setPendingRoomId(room.id);
                setJoinPasswordOpen(true);
                return;
              }
              lastJoinAttemptRoomIdRef.current = room.id;
              wsClient.send("/app/room/join", { roomId: room.id, password: "" });
            }}
            onCreateRoom={() => setCreateRoomOpen(true)}
            onEditNickname={() => setNicknameDialogOpen(true)}
            onToggleTheme={onToggleTheme}
          />
        </Box>

        <Box sx={{ width: { xs: "100%", md: "44%" }, minHeight: { md: "95vh" }, height: { md: "95vh" } }}>
          <Stack spacing={1.2} sx={{ height: "100%" }}>
            <Box sx={{ px: 1 }}>
              <Typography variant="h5">{activeRoom?.name ?? "MeshDrop"}</Typography>
              <Typography color="text.secondary">{roomTitleMeta}</Typography>
            </Box>
            <Box sx={{ flex: 1, minHeight: 0 }}>
              <ChatPanel
                room={activeRoom}
                myClientId={state.clientId}
                onSendMessage={(text) =>
                  wsClient.send("/app/chat/send", { roomId: state.activeRoomId, text })
                }
                onSendSnippet={(text) =>
                  wsClient.send("/app/snippet/share", { roomId: state.activeRoomId, text })
                }
              />
            </Box>
          </Stack>
        </Box>

        <Box sx={{ width: { xs: "100%", md: "28%" } }}>
          <Stack spacing={1.2}>
            <MembersPanel room={activeRoom} />
          </Stack>
        </Box>
      </Box>

      <NicknameDialog
        open={nicknameDialogOpen}
        initialValue={state.nickname || fallbackNickname}
        onClose={() => setNicknameDialogOpen(false)}
        onSave={(nickname) => {
          saveNickname(nickname);
          useMeshStore.getState().setNicknameLocal(nickname);
          wsClient.send("/app/session/nickname", { nickname });
          setNicknameDialogOpen(false);
        }}
      />

      <Dialog open={createRoomOpen} onClose={() => setCreateRoomOpen(false)} fullWidth>
        <DialogTitle>Create Private Room</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 1.2, pt: "10px !important" }}>
          <TextField
            label="Room name"
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
            inputProps={{ maxLength: 48 }}
          />
          <TextField
            label="Password (optional)"
            value={newRoomPassword}
            onChange={(e) => setNewRoomPassword(e.target.value)}
            type="password"
            inputProps={{ maxLength: 64 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateRoomOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => {
              if (!newRoomName.trim()) return;
              wsClient.send("/app/room/create", { name: newRoomName.trim(), password: newRoomPassword });
              setCreateRoomOpen(false);
              setNewRoomName("");
              setNewRoomPassword("");
            }}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={joinPasswordOpen} onClose={() => setJoinPasswordOpen(false)} fullWidth>
        <DialogTitle>Enter Room Password</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            type="password"
            value={joinPassword}
            onChange={(e) => setJoinPassword(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setJoinPasswordOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => {
              lastJoinAttemptRoomIdRef.current = pendingRoomId;
              pendingPasswordCommitRef.current = { roomId: pendingRoomId, password: joinPassword };
              wsClient.send("/app/room/join", { roomId: pendingRoomId, password: joinPassword });
              setJoinPassword("");
              setJoinPasswordOpen(false);
            }}
          >
            Join
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(state.snack)}
        autoHideDuration={3500}
        onClose={() => state.clearSnack()}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert onClose={() => state.clearSnack()} severity={state.snack?.severity ?? "info"} sx={{ width: "100%" }}>
          {state.snack?.message}
        </Alert>
      </Snackbar>
    </AppShell>
  );
}
