import { UniqueConstraintError } from "sequelize";
import { Cliente } from "../models/cliente.model";

export class ClienteNoEncontradoError extends Error {}
export class CorreoDuplicadoError extends Error {}
export class DatosClienteInvalidosError extends Error {}

type ClienteInput = { nombre: string; correo: string };

function validarCliente(data: unknown): asserts data is ClienteInput {
    if (!data || typeof data !== "object") {
        throw new DatosClienteInvalidosError("Se requiere nombre y correo");
    }
    const { nombre, correo } = data as Record<string, unknown>;
    if (typeof nombre !== "string" || !nombre.trim() ||
        typeof correo !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
        throw new DatosClienteInvalidosError("Nombre y correo válido son obligatorios");
    }
}

function convertirError(error: unknown): never {
    if (error instanceof UniqueConstraintError) {
        throw new CorreoDuplicadoError("Ya existe un cliente con ese correo");
    }
    throw error;
}

export const obtenerClientes = async () => Cliente.findAll();

export const obtenerClienteId = async (id: number) => {
    const cliente = await Cliente.findByPk(id);
    if (!cliente) throw new ClienteNoEncontradoError("Cliente no encontrado");
    return cliente;
};

export const crearCliente = async (data: unknown) => {
    validarCliente(data);
    try {
        return await Cliente.create({ nombre: data.nombre.trim(), correo: data.correo.trim().toLowerCase() });
    } catch (error) {
        return convertirError(error);
    }
};

export const actualizarCliente = async (id: number, data: unknown) => {
    validarCliente(data);
    const cliente = await obtenerClienteId(id);
    try {
        await cliente.update({ nombre: data.nombre.trim(), correo: data.correo.trim().toLowerCase() });
        return cliente;
    } catch (error) {
        return convertirError(error);
    }
};

export const eliminarCliente = async (id: number) => {
    const cliente = await obtenerClienteId(id);
    await cliente.destroy();
};
