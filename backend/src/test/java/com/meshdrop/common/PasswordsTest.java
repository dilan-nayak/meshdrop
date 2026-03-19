package com.meshdrop.common;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PasswordsTest {

    @Test
    void verifiesCorrectPasswordAndRejectsWrongOne() {
        String hash = Passwords.hash("demo-pass-123");
        assertTrue(Passwords.verify("demo-pass-123", hash));
        assertFalse(Passwords.verify("wrong-pass", hash));
    }

    @Test
    void rejectsMalformedHashPayload() {
        assertFalse(Passwords.verify("anything", "not-a-valid-hash"));
    }
}

