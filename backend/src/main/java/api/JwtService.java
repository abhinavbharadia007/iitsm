package api;

import java.util.Date;

import javax.crypto.SecretKey;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

public class JwtService {

    // The secret used to SIGN tokens. In production this lives in config, never in code.
    private final SecretKey key = Keys.hmacShaKeyFor(
            "iitsm-super-secret-key-that-is-long-enough-32b!".getBytes());

    private final long validityMillis = 1000 * 60 * 60; // token valid for 1 hour

    // Build a signed token that carries the user's id and role.
    public String createToken(String userId, String role) {
        Date now = new Date();
        return Jwts.builder()
                .subject(userId)
                .claim("role", role)
                .issuedAt(now)
                .expiration(new Date(now.getTime() + validityMillis))
                .signWith(key)
                .compact();
    }

    // Verify the signature and pull the user id back out.
    public String getUserId(String token) {
        return parse(token).getSubject();
    }

    // Verify the signature and pull the role back out.
    public String getRole(String token) {
        return parse(token).get("role", String.class);
    }

    private io.jsonwebtoken.Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
