package com.ristorante.webapp.config;

import org.springframework.http.ResponseCookie;

import java.time.Duration;

public final class JwtCookie {

    public static final String NAME = "__Host-ristorante_access";

    private JwtCookie() {
    }

    public static ResponseCookie accessToken(String token, Duration maxAge) {
        return ResponseCookie.from(NAME, token)
                .httpOnly(true)
                .secure(true)
                .sameSite("Strict")
                .path("/")
                .maxAge(maxAge)
                .build();
    }

    public static ResponseCookie clearAccessToken() {
        return accessToken("", Duration.ZERO);
    }
}
