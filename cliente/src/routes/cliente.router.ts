import type { FastifyInstance, FastifyReply } from "fastify";
import {
    actualizarCliente, ClienteNoEncontradoError, CorreoDuplicadoError,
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

function responderError(error: unknown, reply: FastifyReply) {
    if (error instanceof ClienteNoEncontradoError) return reply.code(404).send({ mensaje: error.message });
    if (error instanceof CorreoDuplicadoError) return reply.code(409).send({ mensaje: error.message });
    if (error instanceof DatosClienteInvalidosError) return reply.code(400).send({ mensaje: error.message });
    throw error;
}

export const clienteRouter = async (app: FastifyInstance) => {
    app.get("/clientes", async () => obtenerClientes());

    app.get<{ Params: { codigo: string } }>("/clientes/:codigo", async (request, reply) => {
        const codigo = Number(request.params.codigo);
        if (!Number.isInteger(codigo) || codigo < 1) return reply.code(400).send({ mensaje: "Código inválido" });
        try { return await obtenerClienteId(codigo); } catch (error) { return responderError(error, reply); }
    });

    app.post("/clientes", { schema: { body: clienteBodySchema } }, async (request, reply) => {
        try { return reply.code(201).send(await crearCliente(request.body)); }
        catch (error) { return responderError(error, reply); }
    });

    app.put<{ Params: { codigo: string } }>("/clientes/:codigo", { schema: { body: clienteBodySchema } }, async (request, reply) => {
        const codigo = Number(request.params.codigo);
        if (!Number.isInteger(codigo) || codigo < 1) return reply.code(400).send({ mensaje: "Código inválido" });
        try { return await actualizarCliente(codigo, request.body); } catch (error) { return responderError(error, reply); }
    });

    app.delete<{ Params: { codigo: string } }>("/clientes/:codigo", async (request, reply) => {
        const codigo = Number(request.params.codigo);
        if (!Number.isInteger(codigo) || codigo < 1) return reply.code(400).send({ mensaje: "Código inválido" });
        try {
            await eliminarCliente(codigo);
            return reply.code(204).send();
        } catch (error) { return responderError(error, reply); }
    });
};
