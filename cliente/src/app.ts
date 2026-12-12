import fastify from "fastify";
import swagger from "@fastify/swagger";
import swaggerUI from "@fastify/swagger-ui";
import { clienteRouter } from "./routes/cliente.router";

export function buildApp(logger: boolean = true) {
  const app = fastify({ logger });

  app.register(swagger, {
    openapi: {
      info: {
        title: "API de Gestión de Clientes",
        description: "API REST del microservicio encargado de administrar clientes.",
        version: "1.0.0",
      },
      servers: [{
        url: "http://localhost:3001",
        description: "Servidor local del microservicio Cliente",
      }],
      tags: [{ name: "clientes", description: "Operaciones de gestión de clientes" }],
    },
  });

  app.register(swaggerUI, { routePrefix: "/docs" });
  app.register(clienteRouter, { prefix: "/api" });

  return app;
}
