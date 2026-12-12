import type { FastifyInstance, FastifyReply } from "fastify";
import {
    actualizarCliente, actualizarClienteParcial, ClienteNoEncontradoError, CorreoDuplicadoError,
    crearCliente, DatosClienteInvalidosError, eliminarCliente,
    obtenerClienteId, obtenerClientes,
} from "../controllers/cliente.controller";

const clienteBodySchema = {
    type: "object",
    additionalProperties: false,
    required: ["nombre", "correo"],
    properties: {
        nombre: { type: "string", minLength: 1, maxLength: 120 },
        correo: { type: "string", minLength: 3, maxLength: 254, format: "email" },
    },
} as const;

const clientePatchBodySchema = {
    type: "object",
    additionalProperties: false,
    minProperties: 1,
    properties: {
        nombre: { type: "string", minLength: 1, maxLength: 120 },
        correo: { type: "string", minLength: 3, maxLength: 254, format: "email" },
    },
} as const;

// Sequelize model instances serialize these declared attributes as plain JSON.
// Additional properties stay allowed so the response serializer does not strip
// valid model fields should the model gain attributes later.
const clienteResponseSchema = {
    type: "object",
    additionalProperties: true,
    required: ["codigo", "nombre", "correo"],
    properties: {
        codigo: { type: "integer", description: "Identificador autogenerado del cliente" },
        nombre: { type: "string", maxLength: 120 },
        correo: { type: "string", maxLength: 254, format: "email" },
    },
} as const;

const errorResponseSchema = {
    anyOf: [
        {
            type: "object",
            required: ["mensaje"],
            additionalProperties: true,
            properties: { mensaje: { type: "string" } },
        },
        {
            type: "object",
            additionalProperties: true,
            properties: {
                statusCode: { type: "integer" },
                error: { type: "string" },
                message: { type: "string" },
            },
        },
    ],
} as const;

const codigoParamsSchema = {
    type: "object",
    required: ["codigo"],
    properties: {
        codigo: { type: "string", description: "Código numérico del cliente" },
    },
} as const;

const clienteTag = ["clientes"];

function responderError(error: unknown, reply: FastifyReply) {
    if (error instanceof ClienteNoEncontradoError) return reply.code(404).send({ mensaje: error.message });
    if (error instanceof CorreoDuplicadoError) return reply.code(409).send({ mensaje: error.message });
    if (error instanceof DatosClienteInvalidosError) return reply.code(400).send({ mensaje: error.message });
    throw error;
}

export const clienteRouter = async (app: FastifyInstance) => {
    app.get("/clientes", {
        schema: {
            summary: "Listar clientes",
            description: "Devuelve todos los clientes registrados.",
            tags: clienteTag,
            response: {
                200: {
                    type: "array",
                    items: clienteResponseSchema,
                    description: "Lista de clientes",
                },
            },
        },
    }, async () => obtenerClientes());

    app.get<{ Params: { codigo: string } }>("/clientes/:codigo", {
        schema: {
            summary: "Consultar cliente",
            description: "Busca un cliente mediante su código.",
            tags: clienteTag,
            params: codigoParamsSchema,
            response: {
                200: { ...clienteResponseSchema, description: "Cliente encontrado" },
                400: { ...errorResponseSchema, description: "Código inválido" },
                404: { ...errorResponseSchema, description: "Cliente no encontrado" },
            },
        },
    }, async (request, reply) => {
        const codigo = Number(request.params.codigo);
        if (!Number.isInteger(codigo) || codigo < 1) return reply.code(400).send({ mensaje: "Código inválido" });
        try { return await obtenerClienteId(codigo); } catch (error) { return responderError(error, reply); }
    });

    app.post("/clientes", {
        schema: {
            summary: "Crear cliente",
            description: "Registra un cliente nuevo.",
            tags: clienteTag,
            body: clienteBodySchema,
            response: {
                201: { ...clienteResponseSchema, description: "Cliente creado" },
                400: { ...errorResponseSchema, description: "Cuerpo o datos inválidos" },
                409: { ...errorResponseSchema, description: "El correo ya está registrado" },
            },
        },
    }, async (request, reply) => {
        try { return reply.code(201).send(await crearCliente(request.body)); }
        catch (error) { return responderError(error, reply); }
    });

    app.put<{ Params: { codigo: string } }>("/clientes/:codigo", {
        schema: {
            summary: "Actualizar cliente",
            description: "Actualiza el nombre y correo de un cliente existente.",
            tags: clienteTag,
            params: codigoParamsSchema,
            body: clienteBodySchema,
            response: {
                200: { ...clienteResponseSchema, description: "Cliente actualizado" },
                400: { ...errorResponseSchema, description: "Código, cuerpo o datos inválidos" },
                404: { ...errorResponseSchema, description: "Cliente no encontrado" },
                409: { ...errorResponseSchema, description: "El correo ya está registrado" },
            },
        },
    }, async (request, reply) => {
        const codigo = Number(request.params.codigo);
        if (!Number.isInteger(codigo) || codigo < 1) return reply.code(400).send({ mensaje: "Código inválido" });
        try { return await actualizarCliente(codigo, request.body); } catch (error) { return responderError(error, reply); }
    });

    app.patch<{ Params: { codigo: string } }>("/clientes/:codigo", {
        schema: {
            summary: "Actualizar parcialmente un cliente",
            description: "Actualiza uno o ambos campos del cliente. Debe enviarse al menos nombre o correo.",
            tags: clienteTag,
            params: codigoParamsSchema,
            body: clientePatchBodySchema,
            response: {
                200: { ...clienteResponseSchema, description: "Cliente actualizado" },
                400: { ...errorResponseSchema, description: "Código o cuerpo inválido" },
                404: { ...errorResponseSchema, description: "Cliente no encontrado" },
                409: { ...errorResponseSchema, description: "El correo ya está registrado" },
            },
        },
        preValidation: async (request, reply) => {
            const body = request.body;
            if (body && typeof body === "object" && !Array.isArray(body) &&
                Object.keys(body).some((campo) => campo !== "nombre" && campo !== "correo")) {
                return reply.code(400).send({ mensaje: "No se permiten propiedades adicionales" });
            }
        },
    }, async (request, reply) => {
        const codigo = Number(request.params.codigo);
        if (!Number.isInteger(codigo) || codigo < 1) return reply.code(400).send({ mensaje: "Código inválido" });
        try { return await actualizarClienteParcial(codigo, request.body); }
        catch (error) { return responderError(error, reply); }
    });

    app.delete<{ Params: { codigo: string } }>("/clientes/:codigo", {
        schema: {
            summary: "Eliminar cliente",
            description: "Elimina un cliente existente.",
            tags: clienteTag,
            params: codigoParamsSchema,
            response: {
                204: { description: "Cliente eliminado; respuesta sin cuerpo" },
                400: { ...errorResponseSchema, description: "Código inválido" },
                404: { ...errorResponseSchema, description: "Cliente no encontrado" },
            },
        },
    }, async (request, reply) => {
        const codigo = Number(request.params.codigo);
        if (!Number.isInteger(codigo) || codigo < 1) return reply.code(400).send({ mensaje: "Código inválido" });
        try {
            await eliminarCliente(codigo);
            return reply.code(204).send();
        } catch (error) { return responderError(error, reply); }
    });
};
