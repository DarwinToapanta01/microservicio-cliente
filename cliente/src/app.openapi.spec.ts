import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { Cliente } from "./models/cliente.model";
import { buildApp } from "./app";

describe("documentación OpenAPI de clientes", () => {
  let app: ReturnType<typeof buildApp>;

  beforeEach(() => {
    app = buildApp(false);
  });

  afterEach(async () => {
    await app.close();
  });

  it("genera el documento JSON con metadatos y operaciones CRUD", async () => {
    const response = await app.inject({ method: "GET", url: "/docs/json" });
    const document = response.json();

    expect(response.statusCode).toBe(200);
    expect(document.info).toMatchObject({
      title: "API de Gestión de Clientes",
      description: "API REST del microservicio encargado de administrar clientes.",
      version: "1.0.0",
    });
    expect(document.servers).toContainEqual(expect.objectContaining({ url: "http://localhost:3001" }));
    expect(document.paths["/api/clientes"]).toHaveProperty("get");
    expect(document.paths["/api/clientes"]).toHaveProperty("post");
    expect(document.paths["/api/clientes/{codigo}"]).toHaveProperty("get");
    expect(document.paths["/api/clientes/{codigo}"]).toHaveProperty("put");
    expect(document.paths["/api/clientes/{codigo}"]).toHaveProperty("patch");
    expect(document.paths["/api/clientes/{codigo}"]).toHaveProperty("delete");
    expect(document.paths["/api/clientes"].get.responses).toHaveProperty("200");
    expect(document.paths["/api/clientes"].post.requestBody.content["application/json"].schema.required)
      .toEqual(["nombre", "correo"]);
    expect(document.paths["/api/clientes"].post.responses).toHaveProperty("201");
    expect(document.paths["/api/clientes/{codigo}"].get.parameters).toContainEqual(
      expect.objectContaining({ name: "codigo", in: "path", required: true }),
    );
    expect(document.paths["/api/clientes/{codigo}"].put.responses).toHaveProperty("409");
    expect(document.paths["/api/clientes/{codigo}"].patch.requestBody.content["application/json"].schema.minProperties)
      .toBe(1);
    expect(document.paths["/api/clientes/{codigo}"].patch.responses).toMatchObject({
      "200": expect.any(Object),
      "400": expect.any(Object),
      "404": expect.any(Object),
      "409": expect.any(Object),
    });
    expect(document.paths["/api/clientes/{codigo}"].delete.responses).toHaveProperty("204");
  });

  it("sirve Swagger UI en /docs", async () => {
    const ui = await app.inject({ method: "GET", url: "/docs" });

    expect(ui.statusCode).toBe(200);
    expect(ui.headers["content-type"]).toContain("text/html");
  });

  it("serializa instancias Sequelize con el mismo JSON público del modelo", async () => {
    const originalFindAll = Cliente.findAll;
    (Cliente as any).findAll = async () => [Cliente.build({
      codigo: 8,
      nombre: "Ana",
      correo: "ana@example.com",
    })];

    try {
      const response = await app.inject({ method: "GET", url: "/api/clientes" });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([{ codigo: 8, nombre: "Ana", correo: "ana@example.com" }]);
    } finally {
      (Cliente as any).findAll = originalFindAll;
    }
  });
});
