package com.example.api_gateway;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
        "JWT_SECRET=test-only-secret-that-is-at-least-32-bytes-long",
        "AUTH_ADMIN_USER=admin-test",
        "AUTH_ADMIN_PASSWORD=admin-test-password-long",
        "AUTH_USER_USER=user-test",
        "AUTH_USER_PASSWORD=user-test-password-long"
})
class ApiGatewayApplicationTests {
    @Test
    void contextLoads() { }
}