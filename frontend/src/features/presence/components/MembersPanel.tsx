import { Card, Chip, Stack, Typography } from "@mui/material";
import type { RoomSnapshot } from "../../../shared/types/realtime";

type Props = {
  room: RoomSnapshot | undefined;
};

export function MembersPanel({ room }: Props) {
  return (
    <Card sx={{ p: 2, borderRadius: 1 }}>
      <Typography variant="subtitle1" sx={{ mb: 1 }}>
        Members
      </Typography>
      <Stack direction="row" gap={1} flexWrap="wrap">
        {/* Members are room-scoped; this list updates from realtime presence events. */}
        {(room?.members ?? []).map((member) => (
          <Chip
            key={member.clientId}
            label={member.nickname}
            sx={{
              borderRadius: 1,
              bgcolor: "rgba(6,199,168,0.12)",
              border: "1px solid rgba(6,199,168,0.28)"
            }}
          />
        ))}
        {!room?.members?.length && <Typography color="text.secondary">No active members.</Typography>}
      </Stack>
    </Card>
  );
}
