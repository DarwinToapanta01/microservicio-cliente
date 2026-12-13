import { UniqueConstraintError } from "sequelize";
import { Cliente } from "../models/cliente.model";

export class ClienteNoEncontradoError extends Error {}
export class CorreoDuplicadoError extends Error {}
export class DatosClienteInvalidosError extends Error {}

type ClienteInput = { nombre: string; correo: string };
type ClientePatchInput = Partial<ClienteInput>;

function correoValido(correo: string): boolean {
    const normalizado = correo.trim();
    if (/\s/.test(normalizado)) return false;
    const arroba = normalizado.indexOf("@");
    if (arroba <= 0 || arroba !== normalizado.lastIndexOf("@")) return false;
    const dominio = normalizado.slice(arroba + 1);
    const punto = dominio.indexOf(".");
    return punto > 0 && punto < dominio.length - 1;
}

function validarCliente(data: unknown): asserts data is ClienteInput {
    if (!data || typeof data !== "object") {
        throw new DatosClienteInvalidosError("Se requiere nombre y correo");
    }
    const { nombre, correo } = data as Record<string, unknown>;
    if (typeof nombre !== "string" || !nombre.trim() ||
        typeof correo !== "string" || !correoValido(correo)) {
        throw new DatosClienteInvalidosError("Nombre y correo válido son obligatorios");
    }
}

function convertirError(error: unknown): never {
    if (error instanceof UniqueConstraintError) {
        throw new CorreoDuplicadoError("Ya existe un cliente con ese correo");
    }
    throw error;
}

function validarClienteParcial(data: unknown): asserts data is ClientePatchInput {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new DatosClienteInvalidosError("Se requiere al menos nombre o correo");
    }

    const campos = data as Record<string, unknown>;
    const claves = Object.keys(campos);
    if (claves.length === 0 || claves.some((campo) => campo !== "nombre" && campo !== "correo")) {
        throw new DatosClienteInvalidosError("Se requiere al menos un campo actualizable y no se permiten propiedades adicionales");
    }
    if ("nombre" in campos && (typeof campos.nombre !== "string" || !campos.nombre.trim() || campos.nombre.length > 120)) {
        throw new DatosClienteInvalidosError("El nombre debe ser una cadena no vacía de hasta 120 caracteres");
    }
    if ("correo" in campos && (typeof campos.correo !== "string" ||
        campos.correo.length > 254 || !correoValido(campos.correo))) {
        throw new DatosClienteInvalidosError("El correo debe tener un formato válido");
    }
}

async function actualizarCamposCliente(id: number, cambios: ClientePatchInput) {
    const cliente = await obtenerClienteId(id);
    try {
        await cliente.update(cambios);
        return cliente;
    } catch (error) {
        return convertirError(error);
    }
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
    return actualizarCamposCliente(id, {
        nombre: data.nombre.trim(),
        correo: data.correo.trim().toLowerCase(),
    });
};

export const actualizarClienteParcial = async (id: number, data: unknown) => {
    validarClienteParcial(data);
    const cambios: ClientePatchInput = {};
    if (data.nombre !== undefined) cambios.nombre = data.nombre.trim();
    if (data.correo !== undefined) cambios.correo = data.correo.trim().toLowerCase();
    return actualizarCamposCliente(id, cambios);
};

export const eliminarCliente = async (id: number) => {
    const cliente = await obtenerClienteId(id);
    await cliente.destroy();
};
