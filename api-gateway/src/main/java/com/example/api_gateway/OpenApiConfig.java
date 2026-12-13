package com.example.api_gateway;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {
    @Bean
    OpenAPI gatewayOpenApi() {
        return new OpenAPI().info(new Info()
                .title("API Gateway")
                .version("1.0.0")
                .description("Punto de entrada a las APIs de Cliente, Producto y Factura. " +
                        "Swagger UI permite consultar las especificaciones de cada servicio. " +
                        "Las operaciones /api/** conservan la autenticación JWT y autorización por roles del Gateway."));
    }
}
