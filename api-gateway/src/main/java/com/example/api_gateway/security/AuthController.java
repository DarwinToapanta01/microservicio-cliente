package com.example.api_gateway.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;

@RestController
public class AuthController {
    private final JwtTokenService tokens;
    private final String adminUser;
    private final String adminPassword;
    private final String regularUser;
    private final String regularPassword;

    public AuthController(JwtTokenService tokens,
            @Value("${AUTH_ADMIN_USER:}") String adminUser,
            @Value("${AUTH_ADMIN_PASSWORD:}") String adminPassword,
            @Value("${AUTH_USER_USER:}") String regularUser,
            @Value("${AUTH_USER_PASSWORD:}") String regularPassword) {
        this.tokens = tokens;
        this.adminUser = adminUser;
        this.adminPassword = adminPassword;
        this.regularUser = regularUser;
        this.regularPassword = regularPassword;
        if (!validUser(adminUser, adminPassword) || !validUser(regularUser, regularPassword) || adminUser.equals(regularUser)) {
            throw new IllegalStateException("Set distinct users and passwords of at least 12 characters in the environment");
        }
    }

    @PostMapping("/auth/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        if (request == null || request.username() == null || request.password() == null ||
                request.username().isBlank() || request.username().length() > 80 || request.password().length() > 128) {
            return ResponseEntity.badRequest().body(Map.of("status", 400, "message", "username and password are required"));
        }
        if (adminUser.isBlank() || adminPassword.isBlank() || regularUser.isBlank() || regularPassword.isBlank()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("status", 503, "message", "Authentication is not configured"));
        }
        String role = null;
        if (constantTimeEquals(request.username(), adminUser) && constantTimeEquals(request.password(), adminPassword)) {
            role = "ADMINISTRADOR";
        } else if (constantTimeEquals(request.username(), regularUser) && constantTimeEquals(request.password(), regularPassword)) {
            role = "USUARIO";
        }
        if (role == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("status", 401, "message", "Invalid username or password"));
        String token = tokens.createToken(request.username(), role);
        return ResponseEntity.ok(Map.of("access_token", token, "token_type", "Bearer",
                "expires_in", tokens.getExpirationSeconds(), "role", role));
    }

    private boolean validUser(String username, String password) {
        return username != null && username.length() >= 3 && !username.startsWith("REPLACE_WITH") &&
                password != null && password.length() >= 12 && !password.startsWith("REPLACE_WITH");
    }
    private boolean constantTimeEquals(String left, String right) {
        return MessageDigest.isEqual(left.getBytes(StandardCharsets.UTF_8), right.getBytes(StandardCharsets.UTF_8));
    }

    public record LoginRequest(String username, String password) {}
}
