import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import Fastify from "fastify";
import { Cliente } from "../models/cliente.model";
import { clienteRouter } from "./cliente.router";

const metodos = ["findAll", "findByPk", "create"] as const;
const originais = new Map<string, unknown>();
let app: ReturnType<typeof Fastify>;

beforeEach(async () => {
  for (const metodo of metodos) originais.set(metodo, (Cliente as any)[metodo]);
  app = Fastify();
  await app.register(clienteRouter, { prefix: "/api" });
});

afterEach(async () => {
  for (const metodo of metodos) (Cliente as any)[metodo] = originais.get(metodo);
  await app.close();
});

describe("API de clientes", () => {
  it("lista clientes", async () => {
    (Cliente as any).findAll = async () => [{ codigo: 1, nombre: "Ana", correo: "ana@example.com" }];
    const response = await app.inject({ method: "GET", url: "/api/clientes" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toHaveLength(1);
  });

  it("crea un cliente leyendo el cuerpo y normaliza el correo", async () => {
    (Cliente as any).create = async (data: any) => ({ codigo: 7, ...data });
    const response = await app.inject({
      method: "POST", url: "/api/clientes",
      payload: { nombre: "Ana", correo: "ANA@EXAMPLE.COM" },
    });
    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({ codigo: 7, nombre: "Ana", correo: "ana@example.com" });
  });

  it("rechaza cuerpo inválido y código inexistente con sus códigos HTTP", async () => {
    (Cliente as any).findByPk = async () => null;
    const invalid = await app.inject({ method: "POST", url: "/api/clientes", payload: { nombre: "", correo: "x" } });
    const missing = await app.inject({ method: "GET", url: "/api/clientes/91" });
    expect(invalid.statusCode).toBe(400);
    expect(missing.statusCode).toBe(404);
  });

  it("actualiza y elimina un cliente existente", async () => {
    const cliente = {
      codigo: 3, nombre: "Ana", correo: "ana@example.com",
      update: async function (this: any, data: any) { Object.assign(this, data); return this; },
      destroy: async () => undefined,
    };
    (Cliente as any).findByPk = async () => cliente;
    const updated = await app.inject({
      method: "PUT", url: "/api/clientes/3",
      payload: { nombre: "Ana María", correo: "ana@example.com" },
    });
    const deleted = await app.inject({ method: "DELETE", url: "/api/clientes/3" });
    expect(updated.statusCode).toBe(200);
    expect(updated.json().nombre).toBe("Ana María");
    expect(deleted.statusCode).toBe(204);
  });

  it("PATCH actualiza solo el nombre y conserva el correo", async () => {
    const cliente = clienteActualizable();
    (Cliente as any).findByPk = async () => cliente;

    const response = await app.inject({
      method: "PATCH", url: "/api/clientes/3", payload: { nombre: "  Ana María  " },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ codigo: 3, nombre: "Ana María", correo: "ana@example.com" });
  });

  it("PATCH actualiza solo el correo y conserva el nombre", async () => {
    const cliente = clienteActualizable();
    (Cliente as any).findByPk = async () => cliente;

    const response = await app.inject({
      method: "PATCH", url: "/api/clientes/3", payload: { correo: "ANA2@EXAMPLE.COM" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ codigo: 3, nombre: "Ana", correo: "ana2@example.com" });
  });

  it("PATCH actualiza ambos campos cuando se envían", async () => {
    const cliente = clienteActualizable();
    (Cliente as any).findByPk = async () => cliente;

    const response = await app.inject({
      method: "PATCH", url: "/api/clientes/3",
      payload: { nombre: "Ana María", correo: "ANA2@EXAMPLE.COM" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ codigo: 3, nombre: "Ana María", correo: "ana2@example.com" });
  });

  it("PATCH rechaza un cuerpo vacío", async () => {
    const response = await app.inject({ method: "PATCH", url: "/api/clientes/3", payload: {} });
    expect(response.statusCode).toBe(400);
  });

  it("PATCH rechaza un nombre vacío", async () => {
    const response = await app.inject({ method: "PATCH", url: "/api/clientes/3", payload: { nombre: "   " } });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toHaveProperty("mensaje");
  });

  it("PATCH rechaza un correo inválido", async () => {
    const response = await app.inject({ method: "PATCH", url: "/api/clientes/3", payload: { correo: "no-es-correo" } });
    expect(response.statusCode).toBe(400);
  });

  it("PATCH rechaza propiedades adicionales", async () => {
    const response = await app.inject({
      method: "PATCH", url: "/api/clientes/3", payload: { nombre: "Ana", codigo: 7 },
    });
    expect(response.statusCode).toBe(400);
  });

  it("PATCH rechaza un identificador inválido", async () => {
    const response = await app.inject({ method: "PATCH", url: "/api/clientes/abc", payload: { nombre: "Ana" } });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toHaveProperty("mensaje");
  });

  it("PATCH devuelve 404 cuando el cliente no existe", async () => {
    (Cliente as any).findByPk = async () => null;
    const response = await app.inject({ method: "PATCH", url: "/api/clientes/91", payload: { nombre: "Ana" } });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toHaveProperty("mensaje", "Cliente no encontrado");
  });

  it("PATCH devuelve 409 cuando el correo ya existe", async () => {
    const cliente = clienteActualizable();
    cliente.update = async () => {
      throw new (await import("sequelize")).UniqueConstraintError({ errors: [] });
    };
    (Cliente as any).findByPk = async () => cliente;

    const response = await app.inject({
      method: "PATCH", url: "/api/clientes/3", payload: { correo: "ocupado@example.com" },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toHaveProperty("mensaje", "Ya existe un cliente con ese correo");
  });

  it("devuelve 409 cuando el correo ya existe", async () => {
    (Cliente as any).create = async () => { throw new (await import("sequelize")).UniqueConstraintError({ errors: [] }); };
    const response = await app.inject({
      method: "POST", url: "/api/clientes",
      payload: { nombre: "Ana", correo: "ana@example.com" },
    });
    expect(response.statusCode).toBe(409);
  });
});

function clienteActualizable() {
  return {
    codigo: 3,
    nombre: "Ana",
    correo: "ana@example.com",
    update: async function (this: any, data: any) {
      Object.assign(this, data);
      return this;
    },
  };
}
