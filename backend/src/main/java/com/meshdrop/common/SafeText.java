package com.meshdrop.common;

/**
 * Small text sanitizer used for user-provided fields.
 * Keeps printable characters and common whitespace, then trims ends.
 */
public final class SafeText {
    private SafeText() {
    }

    public static String normalize(String raw) {
        if (raw == null) {
            return "";
        }
        // Build a cleaned string character by character.
        // This avoids passing control characters deeper into the app.
        StringBuilder out = new StringBuilder(raw.length());
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c == '\n' || c == '\r' || c == '\t' || (c >= 32 && c != 127)) {
                out.append(c);
            }
        }
        return out.toString().trim();
    }
}
