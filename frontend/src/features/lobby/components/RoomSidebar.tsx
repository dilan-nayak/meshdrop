import AddIcon from "@mui/icons-material/Add";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import LockIcon from "@mui/icons-material/Lock";
import LockOpenIcon from "@mui/icons-material/LockOpen";
import PublicIcon from "@mui/icons-material/Public";
import PersonIcon from "@mui/icons-material/Person";
import {
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  Typography
} from "@mui/material";
import type { RoomSummary } from "../../../shared/types/realtime";
import { formatCountdown } from "../../../shared/utils/format";

type Props = {
  nickname: string;
  activeRoomId: string;
  rooms: RoomSummary[];
  unlockedRoomIds: string[];
  onSelectRoom: (room: RoomSummary) => void;
  onCreateRoom: () => void;
  onEditNickname: () => void;
  onToggleTheme: () => void;
  themeMode: "light" | "dark";
};

export function RoomSidebar({
  nickname,
  activeRoomId,
  rooms,
  unlockedRoomIds,
  onSelectRoom,
  onCreateRoom,
  onEditNickname,
  onToggleTheme,
  themeMode
}: Props) {
  return (
    <Card sx={{ p: 2.2, height: "100%", bgcolor: "background.paper", borderRadius: 1 }}>
      <Stack spacing={2}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: "-0.02em" }}>
              MeshDrop
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Local network sharing
            </Typography>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <IconButton onClick={onToggleTheme} size="small" aria-label="Toggle theme">
              {themeMode === "dark" ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
            </IconButton>
            <Avatar sx={{ bgcolor: "primary.main" }}>
              <PersonIcon />
            </Avatar>
          </Box>
        </Box>

        <Box>
          <Typography variant="overline" color="text.secondary">
            Nickname
          </Typography>
          <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
            <Chip label={nickname} color="primary" variant="outlined" />
            <IconButton size="small" onClick={onEditNickname}>
              <Typography variant="caption">Edit</Typography>
            </IconButton>
          </Box>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={onCreateRoom}
          sx={{
            background: "linear-gradient(90deg, #315CFF 0%, #00C2A8 100%)",
            boxShadow: "0 10px 24px rgba(49,92,255,0.32)"
          }}
        >
          Create Private Room
        </Button>

        <Box>
          <Typography variant="overline" color="text.secondary">
            Room Lobby
          </Typography>
          <List dense sx={{ mt: 1 }}>
            {rooms.map((room) => (
              <ListItemButton
                key={room.id}
                selected={room.id === activeRoomId}
                onClick={() => onSelectRoom(room)}
                sx={{
                  borderRadius: 0.8,
                  mb: 0.6,
                  border: room.id === activeRoomId ? "1px solid" : "1px solid transparent",
                  borderColor: room.id === activeRoomId ? "primary.main" : "transparent",
                  bgcolor: room.id === activeRoomId ? "rgba(35,83,255,0.08)" : "transparent"
                }}
              >
                <ListItemText
                  primary={room.name}
                  secondary={
                    room.type === "GLOBAL"
                      ? `${room.memberCount} active • always available`
                      : `${room.memberCount} active • expires in ${formatCountdown(room.expiresAt)}`
                  }
                />
                {/* Lock icon means password is required; unlocked means this browser already has cached password. */}
                {room.passwordProtected ? (
                  unlockedRoomIds.includes(room.id) ? (
                    <LockOpenIcon fontSize="small" color="success" />
                  ) : (
                    <LockIcon fontSize="small" color="action" />
                  )
                ) : (
                  <PublicIcon fontSize="small" color="action" />
                )}
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Stack>
    </Card>
  );
}
