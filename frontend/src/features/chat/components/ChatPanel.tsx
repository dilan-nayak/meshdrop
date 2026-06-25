import CollectionsIcon from "@mui/icons-material/Collections";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import EmojiEmotionsIcon from "@mui/icons-material/EmojiEmotions";
import SendIcon from "@mui/icons-material/Send";
import {
  Box,
  Card,
  Chip,
  Divider,
  IconButton,
  Popover,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme
} from "@mui/material";
import dayjs from "dayjs";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage, RoomSnapshot } from "../../../shared/types/realtime";
import { formatCountdown } from "../../../shared/utils/format";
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
  // Sticker is stored as a text token so the backend can still treat it
  // like a regular chat message without a separate sticker pipeline.
  return `[[sticker:${stickerId}]]`;
}

function getStickerId(text: string): string | null {
  const match = text.trim().match(/^\[\[sticker:([a-z0-9-]+)\]\]$/i);
  return match?.[1] ?? null;
}

function isSnippet(message: ChatMessage) {
  return message.messageType === "SNIPPET";
}

function bubbleColor(isMine: boolean, message: ChatMessage, isDark: boolean) {
  if (isDark) {
    if (isMine) {
      return message.messageType === "SNIPPET" ? "#2a2a2a" : "#262626";
    }
    return message.messageType === "SNIPPET" ? "#1f1f1f" : "#191919";
  }
  if (isMine) {
    return message.messageType === "SNIPPET" ? "#e5e5e5" : "#eeeeee";
  }
  return message.messageType === "SNIPPET" ? "#f5f5f5" : "#ffffff";
}

export function ChatPanel({ room, myClientId, onSendMessage, onSendSnippet }: Props) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const [text, setText] = useState("");
  const [snippet, setSnippet] = useState("");
  const [emojiAnchor, setEmojiAnchor] = useState<HTMLElement | null>(null);
  const [stickerAnchor, setStickerAnchor] = useState<HTMLElement | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const emojiPickerRef = useRef<HTMLElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  const onEmojiClick = useCallback((event: Event) => {
    const custom = event as CustomEvent<any>;
    const detail = custom.detail ?? {};
    const rawEmoji = detail.unicode ?? detail.emoji?.unicode ?? detail.emoji ?? "";
    const emoji = Array.isArray(rawEmoji) ? rawEmoji.join("") : String(rawEmoji);
    if (!emoji) return;
    setText((prev) => `${prev}${emoji}`);
  }, []);

  const bindEmojiPickerRef = useCallback(
    (node: HTMLElement | null) => {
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
    // Run after layout so newly added bubbles have their final height before scrolling.
    window.requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight });
    });
  }, [room?.id, room?.messages.length]);

  const messageTextColor = isDark ? "rgba(250,250,250,0.98)" : "#171717";
  const metaTextColor = isDark ? "rgba(245,245,244,0.72)" : "#737373";

  if (!room) {
    return (
      <Card sx={{ p: 3, height: "100%" }}>
        <Typography color="text.secondary">Loading room chat...</Typography>
      </Card>
    );
  }

  const roomMeta = `${room.members.length} members`;
  const roomExpiryLabel = room.type === "GLOBAL" ? "Global room" : `Expires in ${formatCountdown(room.expiresAt)}`;

  const copyMessageText = async (messageId: string, textToCopy: string) => {
    try {
      // Copy the exact stored message text, including original spacing and line breaks.
      await navigator.clipboard.writeText(textToCopy);
      setCopiedMessageId(messageId);
      window.setTimeout(() => {
        setCopiedMessageId((current) => (current === messageId ? null : current));
      }, 1400);
    } catch (error) {
      console.error("Failed to copy message text", error);
    }
  };

  return (
    <Card
      sx={{
        p: 2.2,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderRadius: 1,
        overflow: "hidden",
        background: isDark
          ? "linear-gradient(180deg, rgba(23,23,23,0.98) 0%, rgba(10,10,10,0.98) 100%)"
          : "linear-gradient(180deg, rgba(255,255,255,0.99) 0%, rgba(250,250,250,0.99) 100%)"
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: { xs: "flex-start", sm: "center" },
          justifyContent: "space-between",
          gap: 1.5,
          flexDirection: { xs: "column", sm: "row" },
          px: 1.4,
          py: 1.35,
          mb: 1.3,
          borderRadius: 1,
          border: isDark ? "1px solid rgba(245,245,244,0.12)" : "1px solid rgba(17,17,17,0.08)",
          background: isDark
            ? "linear-gradient(135deg, rgba(31,31,31,0.98) 0%, rgba(17,17,17,0.98) 100%)"
            : "linear-gradient(135deg, rgba(245,245,245,0.98) 0%, rgba(255,255,255,0.98) 100%)",
          boxShadow: isDark ? "0 12px 30px rgba(0,0,0,0.24)" : "0 12px 28px rgba(17,17,17,0.05)"
        }}
      >
        <Box sx={{ display: "grid", gap: 0.3 }}>
          <Typography variant="overline" color="text.secondary">
            Active room
          </Typography>
          <Typography variant="h5">{room.name}</Typography>
          <Typography variant="body2" color="text.secondary">{roomMeta}</Typography>
        </Box>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Chip
            label={room.type === "GLOBAL" ? "Open room" : "Private room"}
            sx={{
              bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(17,17,17,0.06)",
              border: "1px solid",
              borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(17,17,17,0.08)"
            }}
          />
          <Chip
            label={roomExpiryLabel}
            sx={{
              bgcolor: isDark ? "rgba(245,245,244,0.1)" : "rgba(17,17,17,0.06)",
              color: isDark ? "#f5f5f4" : "#262626",
              border: "1px solid",
              borderColor: isDark ? "rgba(245,245,244,0.14)" : "rgba(17,17,17,0.1)"
            }}
          />
        </Stack>
      </Box>

      <Divider sx={{ mb: 1.5 }} />

      <Box
        ref={messagesContainerRef}
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          pr: 0.8,
          py: 1,
          px: 0.4,
          display: "flex",
          flexDirection: "column",
          gap: 1.1,
          overscrollBehavior: "contain"
        }}
      >
        {room.messages.map((message) => {
          const stickerId = getStickerId(message.text);
          const isCopied = copiedMessageId === message.id;
          const isMine = message.senderClientId === myClientId;

          return (
            <Box
              key={message.id}
              sx={{
                p: 1.35,
                borderRadius: 1,
                bgcolor: bubbleColor(isMine, message, isDark),
                alignSelf: isMine ? "flex-end" : "flex-start",
                width: "auto",
                maxWidth: { xs: "92%", sm: "76%" },
                minWidth: { xs: 0, sm: 180 },
                color: messageTextColor,
                border: isDark ? "1px solid rgba(245,245,244,0.14)" : "1px solid rgba(17,17,17,0.12)",
                borderLeft: isMine
                  ? "4px solid #737373"
                  : isDark
                    ? "4px solid rgba(245,245,244,0.18)"
                    : "4px solid rgba(17,17,17,0.14)",
                position: "relative",
                overflow: "visible",
                boxShadow: isMine
                  ? isDark
                    ? "0 12px 24px rgba(0,0,0,0.3)"
                    : "0 12px 20px rgba(17,17,17,0.1)"
                  : isDark
                    ? "0 12px 24px rgba(0,0,0,0.24)"
                    : "0 8px 18px rgba(17,17,17,0.08)"
              }}
            >
              <Typography
                variant="caption"
                sx={{ color: metaTextColor }}
                display="block"
                textAlign={isSnippet(message) ? "left" : isMine ? "right" : "left"}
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
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 1
                  }}
                >
                  <Typography
                    sx={{
                      flex: 1,
                      whiteSpace: isSnippet(message) ? "pre" : "normal",
                      overflowX: isSnippet(message) ? "auto" : "visible",
                      fontFamily: isSnippet(message)
                        ? "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
                        : "inherit",
                      fontSize: isSnippet(message) ? "0.98rem" : "1.08rem",
                      fontWeight: isSnippet(message) ? 500 : 600,
                      lineHeight: isSnippet(message) ? 1.5 : 1.55,
                      textAlign: isSnippet(message) ? "left" : isMine ? "right" : "left",
                      wordBreak: isSnippet(message) ? "normal" : "break-word"
                    }}
                  >
                    {message.text}
                  </Typography>
                  <Tooltip title={isCopied ? "Copied" : "Copy text"}>
                    <IconButton
                      size="small"
                      onClick={() => copyMessageText(message.id, message.text)}
                      aria-label="Copy message text"
                      sx={{
                        mt: -0.2,
                        ml: 0.5,
                        color: isCopied ? "secondary.main" : metaTextColor,
                        border: isDark ? "1px solid rgba(245,245,244,0.12)" : "1px solid rgba(82,82,82,0.12)",
                        bgcolor: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.65)"
                      }}
                    >
                      <ContentCopyIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Tooltip>
                </Box>
              )}
            </Box>
          );
        })}

        {room.messages.length === 0 && <Typography color="text.secondary">No messages yet.</Typography>}
      </Box>

      <Divider sx={{ my: 1.4 }} />

      <Box
        sx={{
          p: 1.2,
          border: "1px solid",
          borderColor: "divider",
          bgcolor: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.56)"
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
        <IconButton color="primary" onClick={(e) => setEmojiAnchor(e.currentTarget)} aria-label="Open emoji picker" sx={{ border: "1px solid", borderColor: "divider" }}>
          <EmojiEmotionsIcon />
        </IconButton>
        <IconButton color="primary" onClick={(e) => setStickerAnchor(e.currentTarget)} aria-label="Open sticker picker" sx={{ border: "1px solid", borderColor: "divider" }}>
          <CollectionsIcon />
        </IconButton>
        <TextField
          fullWidth
          size="small"
          placeholder="Send a message"
          sx={{
            "& .MuiOutlinedInput-root": {
              borderRadius: 1,
            bgcolor: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.82)"
            }
          }}
          value={text}
          onChange={(e) => setText(e.target.value)}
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
            color: isDark ? "#111111" : "#ffffff",
            boxShadow: isDark ? "0 10px 24px rgba(0,0,0,0.28)" : "0 10px 20px rgba(17,17,17,0.18)",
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

        <TextField
          fullWidth
          multiline
          minRows={2}
          size="small"
          placeholder="Quick text share (clipboard-style)"
          sx={{
            mt: 1,
            "& .MuiOutlinedInput-root": {
              borderRadius: 1,
              bgcolor: isDark ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.82)"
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
              color: isDark ? "#111111" : "#ffffff",
              boxShadow: isDark ? "0 10px 24px rgba(0,0,0,0.28)" : "0 10px 20px rgba(17,17,17,0.16)",
              "&:hover": { opacity: 0.9, bgcolor: "secondary.main" }
            }}
            onClick={() => {
              if (!snippet.trim()) return;
              // Snippet is stored as a separate message type so frontend can render it differently.
              onSendSnippet(snippet.trim());
              setSnippet("");
            }}
            aria-label="Send snippet"
          >
            <SendIcon />
          </IconButton>
        </Box>
      </Box>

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
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 1,
                p: 0.6,
                textAlign: "center",
                "&:hover": { bgcolor: "rgba(115, 115, 115, 0.08)" }
              }}
            >
              <Box component="img" src={`/stickers/${sticker.id}.svg`} alt={sticker.label} sx={{ width: 90, height: 90 }} />
              <Typography variant="caption">{sticker.label}</Typography>
            </Box>
          ))}
        </Box>
      </Popover>
    </Card>
  );
}
