package com.example.api_gateway.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class ApiSecurityFilter implements WebFilter {
    private final JwtTokenService tokens;
    private final ObjectMapper mapper;
    private final ConcurrentHashMap<String, RequestBucket> buckets = new ConcurrentHashMap<>();

    public ApiSecurityFilter(JwtTokenService tokens, ObjectMapper mapper) {
        this.tokens = tokens;
        this.mapper = mapper;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        addSecurityHeaders(exchange);
        String path = exchange.getRequest().getURI().getPath();
        String method = exchange.getRequest().getMethod().name();
        if ("OPTIONS".equals(method)) return chain.filter(exchange);

        int limit = "/auth/login".equals(path) ? 10 : 120;
        String client = exchange.getRequest().getRemoteAddress() == null ? "unknown" :
                exchange.getRequest().getRemoteAddress().getAddress().getHostAddress();
        if (!withinLimit(client, limit)) return writeError(exchange, HttpStatus.TOO_MANY_REQUESTS, "Rate limit exceeded");
        if (!path.equals("/api") && !path.startsWith("/api/")) return chain.filter(exchange);

        String authorization = exchange.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            return writeError(exchange, HttpStatus.UNAUTHORIZED, "Bearer token required");
        }
        var claims = tokens.verify(authorization.substring(7));
        if (claims.isEmpty()) return writeError(exchange, HttpStatus.UNAUTHORIZED, "Invalid or expired token");
        if (!allowed(claims.get().role(), method, path)) return writeError(exchange, HttpStatus.FORBIDDEN, "Insufficient role");
        return chain.filter(exchange);
    }

    boolean allowed(String role, String method, String path) {
        if ("ADMINISTRADOR".equals(role)) return true;
        if (!"USUARIO".equals(role)) return false;
        if ("GET".equals(method)) return true;
        if ("POST".equals(method) && "/api/facturas".equals(path)) return true;
        return "POST".equals(method) && path.matches("/api/facturas/[^/]+/detalles");
    }

    boolean withinLimit(String client, int limit) {
        long minute = Instant.now().getEpochSecond() / 60;
        RequestBucket bucket = buckets.compute(client, (key, current) ->
                current == null || current.minute() != minute ? new RequestBucket(minute, new AtomicInteger()) : current);
        return bucket.count().incrementAndGet() <= limit;
    }

    private void addSecurityHeaders(ServerWebExchange exchange) {
        exchange.getResponse().beforeCommit(() -> {
            var headers = exchange.getResponse().getHeaders();
            headers.set("X-Content-Type-Options", "nosniff");
            headers.set("X-Frame-Options", "DENY");
            headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
            headers.set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'");
            return Mono.empty();
        });
    }

    private Mono<Void> writeError(ServerWebExchange exchange, HttpStatus status, String message) {
        try {
            byte[] body = mapper.writeValueAsBytes(Map.of("status", status.value(), "message", message));
            exchange.getResponse().setStatusCode(status);
            exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
            return exchange.getResponse().writeWith(Mono.just(exchange.getResponse().bufferFactory().wrap(body)));
        } catch (Exception exception) {
            return Mono.error(exception);
        }
    }

    private record RequestBucket(long minute, AtomicInteger count) {}
}
