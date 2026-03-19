import CollectionsIcon from "@mui/icons-material/Collections";
import EmojiEmotionsIcon from "@mui/icons-material/EmojiEmotions";
import SendIcon from "@mui/icons-material/Send";
import {
  Box,
  Card,
  Divider,
  IconButton,
  Popover,
  Stack,
  TextField,
  Typography,
  useTheme
} from "@mui/material";
import dayjs from "dayjs";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage, RoomSnapshot } from "../../../shared/types/realtime";
import "emoji-picker-element";

type Props = {
  room: RoomSnapshot | undefined;
  myClientId: string;
  onSendMessage: (text: string) => void;
  onSendSnippet: (text: string) => void;
};

const STICKERS = [
  { id: "party", label: "Party" },
  { id: "cool", label: "Cool" },
  { id: "great", label: "Great" },
  { id: "love", label: "Love" },
  { id: "wow", label: "Wow" },
  { id: "thanks", label: "Thanks" }
];

function toStickerPayload(stickerId: string) {
  // Sticker is saved as a text token so backend can treat it like a normal message.
  return `[[sticker:${stickerId}]]`;
}

function getStickerId(text: string): string | null {
  // Detect whether this message text is a sticker token.
  const match = text.trim().match(/^\[\[sticker:([a-z0-9-]+)\]\]$/i);
  return match?.[1] ?? null;
}

function bubbleColor(isMine: boolean, message: ChatMessage, isDark: boolean) {
  if (isDark) {
    if (isMine) {
      return message.messageType === "SNIPPET" ? "#21483d" : "#1d3d33";
    }
    return message.messageType === "SNIPPET" ? "#26334d" : "#202b44";
  }
  if (isMine) {
    return message.messageType === "SNIPPET" ? "#dff8ea" : "#e8f7e8";
  }
  return message.messageType === "SNIPPET" ? "#edf3ff" : "#f4f6fb";
}

function isSnippet(message: ChatMessage) {
  return message.messageType === "SNIPPET";
}

export function ChatPanel({ room, myClientId, onSendMessage, onSendSnippet }: Props) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const [text, setText] = useState("");
  const [snippet, setSnippet] = useState("");
  const [emojiAnchor, setEmojiAnchor] = useState<HTMLElement | null>(null);
  const [stickerAnchor, setStickerAnchor] = useState<HTMLElement | null>(null);
  const emojiPickerRef = useRef<HTMLElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  const onEmojiClick = useCallback((event: Event) => {
    const custom = event as CustomEvent<any>;
    const detail = custom.detail ?? {};
    const rawEmoji = detail.unicode ?? detail.emoji?.unicode ?? detail.emoji ?? "";
    const emoji = Array.isArray(rawEmoji) ? rawEmoji.join("") : String(rawEmoji);
    if (!emoji) return;
    // Append clicked emoji to current message input.
    setText((prev) => `${prev}${emoji}`);
  }, []);

  const bindEmojiPickerRef = useCallback(
    (node: HTMLElement | null) => {
      // Rebind event handler when picker node mounts/unmounts.
      if (emojiPickerRef.current) {
        emojiPickerRef.current.removeEventListener("emoji-click", onEmojiClick as EventListener);
      }
      if (node) {
        node.addEventListener("emoji-click", onEmojiClick as EventListener);
      }
      emojiPickerRef.current = node;
    },
    [onEmojiClick]
  );

  useEffect(() => {
    const el = messagesContainerRef.current;
    if (!el || !room) return;
    // Keep chat pinned to latest message.
    el.scrollTop = el.scrollHeight;
  }, [room?.id, room?.messages.length]);

  const messageTextColor = isDark ? "rgba(242,247,255,0.96)" : "#162133";
  const metaTextColor = isDark ? "rgba(208,220,255,0.78)" : "#4e5d78";

  if (!room) {
    return (
      <Card sx={{ p: 3, height: "100%" }}>
        <Typography color="text.secondary">Loading room chat...</Typography>
      </Card>
    );
  }

  return (
    <Card
      sx={{
        p: 2.2,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderRadius: 1,
        overflow: "hidden"
      }}
    >
      <Typography variant="h6" sx={{ letterSpacing: "-0.02em" }}>{room.name}</Typography>
      <Typography variant="body2" color="text.secondary">
        {room.members.length} members
      </Typography>
      <Divider sx={{ my: 1.5 }} />

      <Stack ref={messagesContainerRef} spacing={1} sx={{ flex: 1, minHeight: 0, overflowY: "auto", pr: 0.5 }}>
        {room.messages.map((message) => (
          (() => {
            const stickerId = getStickerId(message.text);
            return (
          <Box
            key={message.id}
            sx={{
              p: 1.2,
              borderRadius: 1,
              bgcolor: bubbleColor(message.senderClientId === myClientId, message, isDark),
              alignSelf: message.senderClientId === myClientId ? "flex-end" : "flex-start",
              width: "fit-content",
              maxWidth: "80%",
              color: messageTextColor,
              border: isDark ? "1px solid rgba(149,179,255,0.36)" : "1px solid #e3e8ef",
              boxShadow: message.senderClientId === myClientId
                ? isDark
                  ? "0 10px 22px rgba(17, 56, 44, 0.45)"
                  : "0 10px 20px rgba(0, 184, 130, 0.18)"
                : isDark
                  ? "0 10px 22px rgba(24, 40, 76, 0.45)"
                  : "0 8px 18px rgba(61, 105, 255, 0.12)"
            }}
          >
            <Typography
              variant="caption"
              sx={{ color: metaTextColor }}
              display="block"
              textAlign={isSnippet(message) ? "left" : message.senderClientId === myClientId ? "right" : "left"}
            >
              {message.senderNickname} • {dayjs(message.timestamp).format("HH:mm:ss")}
            </Typography>
            {stickerId ? (
              <Box
                component="img"
                src={`/stickers/${stickerId}.svg`}
                alt={stickerId}
                sx={{ width: 140, height: 140, objectFit: "contain", mt: 0.6 }}
              />
            ) : (
              <Typography
                sx={{
                  // Snippets keep exact formatting; normal chat wraps naturally.
                  whiteSpace: isSnippet(message) ? "pre" : "normal",
                  overflowX: isSnippet(message) ? "auto" : "visible",
                  fontFamily: isSnippet(message) ? "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" : "inherit",
                  fontSize: isSnippet(message) ? "0.95rem" : "1rem",
                  lineHeight: isSnippet(message) ? 1.45 : 1.5,
                  textAlign: isSnippet(message) ? "left" : message.senderClientId === myClientId ? "right" : "left",
                  wordBreak: isSnippet(message) ? "normal" : "break-word"
                }}
              >
                {message.text}
              </Typography>
            )}
          </Box>
            );
          })()
        ))}
        {room.messages.length === 0 && (
          <Typography color="text.secondary">No messages yet.</Typography>
        )}
      </Stack>

      <Divider sx={{ my: 1.5 }} />
      <Stack direction="row" spacing={1}>
        <IconButton
          color="primary"
          onClick={(e) => setEmojiAnchor(e.currentTarget)}
          aria-label="Open emoji picker"
          sx={{ border: "1px solid rgba(35,83,255,0.2)" }}
        >
          <EmojiEmotionsIcon />
        </IconButton>
        <IconButton
          color="primary"
          onClick={(e) => setStickerAnchor(e.currentTarget)}
          aria-label="Open sticker picker"
          sx={{ border: "1px solid rgba(35,83,255,0.2)" }}
        >
          <CollectionsIcon />
        </IconButton>
        <TextField
          fullWidth
          size="small"
          placeholder="Send a message"
          sx={{
              "& .MuiOutlinedInput-root": {
              borderRadius: 1
              }
            }}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && text.trim()) {
              onSendMessage(text.trim());
              setText("");
            }
          }}
        />
        <IconButton
          color="primary"
          sx={{
            bgcolor: "primary.main",
            color: "white",
            "&:hover": { bgcolor: "primary.dark" }
          }}
          onClick={() => {
            if (!text.trim()) return;
            onSendMessage(text.trim());
            setText("");
          }}
        >
          <SendIcon />
        </IconButton>
      </Stack>
      <Popover
        open={Boolean(emojiAnchor)}
        anchorEl={emojiAnchor}
        onClose={() => setEmojiAnchor(null)}
        anchorOrigin={{ vertical: "top", horizontal: "left" }}
        transformOrigin={{ vertical: "bottom", horizontal: "left" }}
      >
        <Box sx={{ p: 0.7 }}>
          <emoji-picker ref={bindEmojiPickerRef as any}></emoji-picker>
        </Box>
      </Popover>
      <Popover
        open={Boolean(stickerAnchor)}
        anchorEl={stickerAnchor}
        onClose={() => setStickerAnchor(null)}
        anchorOrigin={{ vertical: "top", horizontal: "left" }}
        transformOrigin={{ vertical: "bottom", horizontal: "left" }}
      >
        <Box sx={{ p: 1, width: 260, display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 1 }}>
          {STICKERS.map((sticker) => (
            <Box
              key={sticker.id}
              onClick={() => {
                onSendMessage(toStickerPayload(sticker.id));
                setStickerAnchor(null);
              }}
              sx={{
                cursor: "pointer",
                border: "1px solid rgba(35,83,255,0.2)",
                borderRadius: 1,
                p: 0.6,
                textAlign: "center",
                "&:hover": { bgcolor: "rgba(35,83,255,0.08)" }
              }}
            >
              <Box component="img" src={`/stickers/${sticker.id}.svg`} alt={sticker.label} sx={{ width: 90, height: 90 }} />
              <Typography variant="caption">{sticker.label}</Typography>
            </Box>
          ))}
        </Box>
      </Popover>
      <TextField
        fullWidth
        multiline
        minRows={2}
        size="small"
        placeholder="Quick text share (clipboard-style)"
        sx={{
          mt: 1,
          "& .MuiOutlinedInput-root": {
            borderRadius: 1
          }
        }}
        value={snippet}
        onChange={(e) => setSnippet(e.target.value)}
      />
      <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 0.8 }}>
        <IconButton
          color="primary"
          sx={{
            bgcolor: "secondary.main",
            color: "white",
            "&:hover": { opacity: 0.9, bgcolor: "secondary.main" }
          }}
          onClick={() => {
            if (!snippet.trim()) return;
            // Snippet is sent as a separate message type.
            onSendSnippet(snippet.trim());
            setSnippet("");
          }}
          aria-label="Send snippet"
        >
          <SendIcon />
        </IconButton>
      </Box>
    </Card>
  );
}
