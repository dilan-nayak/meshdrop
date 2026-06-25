import AddIcon from "@mui/icons-material/Add";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import Divider from "@mui/material/Divider";
import LightModeIcon from "@mui/icons-material/LightMode";
import LockIcon from "@mui/icons-material/Lock";
import LockOpenIcon from "@mui/icons-material/LockOpen";
import PersonIcon from "@mui/icons-material/Person";
import PublicIcon from "@mui/icons-material/Public";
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
    <Card
      sx={{
        p: 2.4,
        height: "100%",
        borderRadius: 1,
        color: "#f5f5f4",
        background: (theme) =>
          theme.palette.mode === "dark"
            ? "linear-gradient(180deg, #171717 0%, #0f0f0f 100%)"
            : "linear-gradient(180deg, #1a1a1a 0%, #111111 100%)"
      }}
    >
      <Stack spacing={2.1} sx={{ height: "100%" }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              MeshDrop
            </Typography>
            <Typography variant="body2" sx={{ color: "rgba(245,245,244,0.68)" }}>
              Quiet local communication
            </Typography>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <IconButton
              onClick={onToggleTheme}
              size="small"
              aria-label="Toggle theme"
              sx={{
                border: "1px solid rgba(245,245,244,0.14)",
                color: "#f5f5f4",
                bgcolor: "rgba(255,255,255,0.04)"
              }}
            >
              {themeMode === "dark" ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
            </IconButton>
            <Avatar
              sx={{
                bgcolor: "#f5f5f4",
                color: "#111111",
                boxShadow: "0 14px 28px rgba(0,0,0,0.28)"
              }}
            >
              <PersonIcon />
            </Avatar>
          </Box>
        </Box>

        <Box>
          <Typography variant="overline" sx={{ color: "rgba(245,245,244,0.52)" }}>
            Nickname
          </Typography>
          <Box
            sx={{
              mt: 0.6,
              px: 1.2,
              py: 1,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              border: "1px solid rgba(245,245,244,0.12)",
              bgcolor: "rgba(255,255,255,0.04)"
            }}
          >
            <Chip
              label={nickname}
              sx={{
                maxWidth: 180,
                color: "#f5f5f4",
                bgcolor: "rgba(245,245,244,0.08)",
                border: "1px solid rgba(245,245,244,0.2)"
              }}
            />
            <Button size="small" onClick={onEditNickname} sx={{ minWidth: "auto", px: 1, color: "#e5e5e5" }}>
              Edit
            </Button>
          </Box>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={onCreateRoom}
          sx={{
            py: 1.15,
            background: "linear-gradient(90deg, #f5f5f4 0%, #d4d4d4 100%)",
            color: "#111111",
            boxShadow: "0 18px 34px rgba(0,0,0,0.3)"
          }}
        >
          Create Private Room
        </Button>

        <Divider sx={{ borderColor: "rgba(245,245,244,0.1)" }} />

        <Box sx={{ minHeight: 0, display: "flex", flexDirection: "column", flex: 1 }}>
          <Typography variant="overline" sx={{ color: "rgba(245,245,244,0.52)" }}>
            Room Lobby
          </Typography>
          <List dense sx={{ mt: 1, py: 0 }}>
            {rooms.map((room) => (
              <ListItemButton
                key={room.id}
                selected={room.id === activeRoomId}
                onClick={() => onSelectRoom(room)}
                sx={{
                  px: 1.6,
                  py: 1.35,
                  borderRadius: 1,
                  mb: 0.9,
                  alignItems: "center",
                  position: "relative",
                  overflow: "hidden",
                  border: room.id === activeRoomId ? "1px solid rgba(245,245,244,0.32)" : "1px solid rgba(255,255,255,0.08)",
                  bgcolor: room.id === activeRoomId ? "rgba(245,245,244,0.1)" : "rgba(255,255,255,0.03)",
                  boxShadow: room.id === activeRoomId ? "0 14px 24px rgba(0,0,0,0.18)" : "none",
                  "&::before": {
                    content: '""',
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: 4,
                    background: room.id === activeRoomId ? "linear-gradient(180deg, #f5f5f4 0%, #a3a3a3 100%)" : "transparent"
                  },
                  "&:hover": {
                    bgcolor: room.id === activeRoomId ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.06)"
                  }
                }}
              >
                <ListItemText
                  primaryTypographyProps={{ fontWeight: 700, color: "#f5f5f4" }}
                  secondaryTypographyProps={{ sx: { mt: 0.3, color: "rgba(245,245,244,0.62)" } }}
                  primary={room.name}
                  secondary={
                    room.type === "GLOBAL"
                      ? `${room.memberCount} active • always available`
                      : `${room.memberCount} active • expires in ${formatCountdown(room.expiresAt)}`
                  }
                />
                {/* Lock icon means password is required.
                    Unlocked icon means this browser session already cached the password. */}
                {room.passwordProtected ? (
                  unlockedRoomIds.includes(room.id) ? (
                    <LockOpenIcon fontSize="small" sx={{ color: "#d4d4d4" }} />
                  ) : (
                    <LockIcon fontSize="small" sx={{ color: "rgba(245,245,244,0.62)" }} />
                  )
                ) : (
                  <PublicIcon fontSize="small" sx={{ color: "rgba(245,245,244,0.76)" }} />
                )}
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Stack>
    </Card>
  );
}
