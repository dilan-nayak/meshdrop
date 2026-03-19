const defaultWsUrl = (() => {
  // Use secure websocket automatically when page is served over HTTPS.
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.hostname}:8080/ws`;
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
