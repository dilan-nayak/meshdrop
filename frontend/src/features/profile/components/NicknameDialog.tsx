import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from "@mui/material";
import { useEffect, useState } from "react";

type Props = {
  open: boolean;
  initialValue: string;
  onClose: () => void;
  onSave: (nickname: string) => void;
};

export function NicknameDialog({ open, initialValue, onClose, onSave }: Props) {
  const [nickname, setNickname] = useState(initialValue);

  useEffect(() => {
    // Reset field when dialog opens or when value changed from outside.
    setNickname(initialValue);
  }, [initialValue, open]);

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Set Nickname</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          inputProps={{ maxLength: 32 }}
          placeholder="BlueTiger42"
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={() => {
            if (!nickname.trim()) return;
            onSave(nickname.trim());
          }}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
