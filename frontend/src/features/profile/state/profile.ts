import { generateNickname } from "../../../shared/utils/format";

const KEY = "meshdrop.nickname";
const CLIENT_KEY = "meshdrop.client-key";

export function loadNickname(): string {
  try {
    // Reuse saved nickname if available.
    const existing = localStorage.getItem(KEY);
    if (existing) return existing;
    // Otherwise generate a temporary friendly nickname.
    const generated = generateNickname();
    localStorage.setItem(KEY, generated);
    return generated;
  } catch {
    return generateNickname();
  }
}

export function saveNickname(nickname: string): void {
  try {
    localStorage.setItem(KEY, nickname);
  } catch {
    // Ignore storage failures for ephemeral MVP identity.
  }
}

export function loadClientKey(): string {
  try {
    // clientKey is used by backend to map reconnects to same logical user.
    const existing = sessionStorage.getItem(CLIENT_KEY);
    if (existing) return existing;
    const generated = (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).toString();
    sessionStorage.setItem(CLIENT_KEY, generated);
    return generated;
  } catch {
    return `${Date.now()}-${Math.random()}`;
  }
}
