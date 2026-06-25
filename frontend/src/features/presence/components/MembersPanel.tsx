import { Card, Chip, Stack, Typography } from "@mui/material";
import type { RoomSnapshot } from "../../../shared/types/realtime";

type Props = {
  room: RoomSnapshot | undefined;
};

export function MembersPanel({ room }: Props) {
  return (
    <Card
      sx={{
        p: 2,
        borderRadius: 1,
        background: (theme) =>
          theme.palette.mode === "dark"
            ? "linear-gradient(180deg, rgba(23,23,23,0.98) 0%, rgba(17,17,17,0.98) 100%)"
            : "linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(250,250,250,0.98) 100%)"
      }}
    >
      <Typography variant="overline" color="text.secondary">
        Members
      </Typography>
      <Typography variant="h6" sx={{ mb: 1.4, mt: 0.2 }}>
        {room?.members.length ?? 0} online
      </Typography>
      <Stack gap={1}>
        {/* Members are room-scoped; this list updates from realtime presence events. */}
        {(room?.members ?? []).map((member) => (
          <Stack
            key={member.clientId}
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{
              px: 1.1,
              py: 1,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: (theme) =>
                theme.palette.mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.55)"
            }}
          >
            <Chip
              size="small"
              label=""
              sx={{
                width: 10,
                minWidth: 10,
                height: 10,
                bgcolor: (theme) => (theme.palette.mode === "dark" ? "#d4d4d4" : "#404040"),
                "& .MuiChip-label": { display: "none" }
              }}
            />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {member.nickname}
            </Typography>
          </Stack>
        ))}
        {!room?.members?.length && <Typography color="text.secondary">No active members.</Typography>}
      </Stack>
    </Card>
  );
}
