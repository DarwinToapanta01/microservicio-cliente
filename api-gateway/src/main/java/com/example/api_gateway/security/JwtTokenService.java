package com.example.api_gateway.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;

@Component
public class JwtTokenService {
    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder DECODER = Base64.getUrlDecoder();
    private final byte[] secret;
    private final long expirationSeconds;
    private final ObjectMapper mapper;

    public JwtTokenService(@Value("${JWT_SECRET:}") String secret,
                           @Value("${JWT_EXPIRATION_SECONDS:3600}") long expirationSeconds,
                           ObjectMapper mapper) {
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        if (this.secret.length < 32) throw new IllegalStateException("JWT_SECRET must contain at least 32 bytes");
        if (expirationSeconds < 60 || expirationSeconds > 86400) {
            throw new IllegalStateException("JWT_EXPIRATION_SECONDS must be between 60 and 86400");
        }
        this.expirationSeconds = expirationSeconds;
        this.mapper = mapper;
    }

    public long getExpirationSeconds() { return expirationSeconds; }

    public String createToken(String username, String role) {
        try {
            String header = encode(mapper.writeValueAsBytes(Map.of("alg", "HS256", "typ", "JWT")));
            long now = Instant.now().getEpochSecond();
            String payload = encode(mapper.writeValueAsBytes(Map.of(
                    "sub", username, "role", role, "iat", now, "exp", now + expirationSeconds)));
            String input = header + "." + payload;
            return input + "." + ENCODER.encodeToString(sign(input));
        } catch (Exception exception) {
            throw new IllegalStateException("Could not create access token", exception);
        }
    }

    public Optional<Claims> verify(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) return Optional.empty();
            String input = parts[0] + "." + parts[1];
            if (!MessageDigest.isEqual(sign(input), DECODER.decode(parts[2]))) return Optional.empty();
            JsonNode header = mapper.readTree(DECODER.decode(parts[0]));
            JsonNode payload = mapper.readTree(DECODER.decode(parts[1]));
            if (!"HS256".equals(header.path("alg").asText())) return Optional.empty();
            long exp = payload.path("exp").asLong(0);
            String user = payload.path("sub").asText("");
            String role = payload.path("role").asText("");
            if (exp <= Instant.now().getEpochSecond() || user.isBlank() ||
                    !("ADMINISTRADOR".equals(role) || "USUARIO".equals(role))) return Optional.empty();
            return Optional.of(new Claims(user, role, exp));
        } catch (Exception exception) {
            return Optional.empty();
        }
    }

    private String encode(byte[] value) { return ENCODER.encodeToString(value); }

    private byte[] sign(String value) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret, "HmacSHA256"));
        return mac.doFinal(value.getBytes(StandardCharsets.UTF_8));
    }

    public record Claims(String username, String role, long expiresAt) {}
}
