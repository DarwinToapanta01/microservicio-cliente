package com.example.api_gateway;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webtestclient.autoconfigure.AutoConfigureWebTestClient;
import org.springframework.core.env.Environment;
import org.springframework.test.web.reactive.server.WebTestClient;
import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest(properties = {
        "JWT_SECRET=test-only-secret-that-is-at-least-32-bytes-long",
        "AUTH_ADMIN_USER=admin-test",
        "AUTH_ADMIN_PASSWORD=admin-test-password-long",
        "AUTH_USER_USER=user-test",
        "AUTH_USER_PASSWORD=user-test-password-long"
})
@AutoConfigureWebTestClient
class ApiGatewayApplicationTests {
    @Autowired
    private WebTestClient webTestClient;

    @Autowired
    private Environment environment;

    @Test
    void contextLoads() { }

    @Test
    void publishesGatewayOpenApiAndSwaggerServiceDocuments() {
        webTestClient.get().uri("/v3/api-docs")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.info.title").isEqualTo("API Gateway");

        webTestClient.get().uri("/v3/api-docs/swagger-config")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.urls[0].name").isEqualTo("01 - Cliente")
                .jsonPath("$.urls[0].url").isEqualTo("/docs/clientes-json")
                .jsonPath("$.urls[1].name").isEqualTo("02 - Producto")
                .jsonPath("$.urls[1].url").isEqualTo("/docs/productos-json")
                .jsonPath("$.urls[2].name").isEqualTo("03 - Factura")
                .jsonPath("$.urls[2].url").isEqualTo("/docs/facturas-json");
    }

    @Test
    void routesServiceSpecificationsToTheirPublishedPaths() {
        assertEquals("Path=/docs/clientes-json", environment.getProperty(
                "spring.cloud.gateway.server.webflux.routes[4].predicates[0]"));
        assertEquals("SetPath=/docs/json", environment.getProperty(
                "spring.cloud.gateway.server.webflux.routes[4].filters[0]"));
        assertEquals("Path=/docs/productos-json", environment.getProperty(
                "spring.cloud.gateway.server.webflux.routes[5].predicates[0]"));
        assertEquals("SetPath=/openapi.json", environment.getProperty(
                "spring.cloud.gateway.server.webflux.routes[5].filters[0]"));
        assertEquals("Path=/docs/facturas-json", environment.getProperty(
                "spring.cloud.gateway.server.webflux.routes[6].predicates[0]"));
        assertEquals("SetPath=/docs-json", environment.getProperty(
                "spring.cloud.gateway.server.webflux.routes[6].filters[0]"));
    }
}
