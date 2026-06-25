const defaultWsUrl = (() => {
  // Default to same-origin websocket path.
  // In local dev, Vite proxies /ws to the Spring backend.
  // This is more mobile-friendly because phone needs to reach only port 5173.
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws`;
})();

const defaultStunServers = ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"];

function parseStunServers(): string[] {
  // Kept for future WebRTC/file-share re-enable; harmless in current build.
  const raw = import.meta.env.VITE_STUN_SERVERS as string | undefined;
  if (!raw || !raw.trim()) return defaultStunServers;
  const servers = raw
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return servers.length > 0 ? servers : defaultStunServers;
}

export const env = {
  // Websocket backend URL used by STOMP client.
  wsUrl: import.meta.env.VITE_WS_URL ?? defaultWsUrl,
  stunServers: parseStunServers()
};
