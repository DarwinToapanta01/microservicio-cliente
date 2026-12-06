import { ServiceUnavailableException, Injectable, NotFoundException, HttpException  } from '@nestjs/common';

import { Producto } from '../models/producto.model.js';

@Injectable()
export class ProductoClienteServicio {

    private readonly url = (process.env.PRODUCTOS_URL ?? 'http://servicio-producto:3002/api/productos').replace(/\/$/, '');

    //private readonly url = "http://127.0.0.1:3002/api/productos";

    async consultar(codigo: number): Promise<Producto> {
        try {
            const respuesta = await fetch(`${this.url}/${codigo}`, { signal: AbortSignal.timeout(5000) });
            if (respuesta.status === 404) {
                throw new NotFoundException("Producto no encontrado")
            }
            if (!respuesta.ok) {
                throw new ServiceUnavailableException("Error al consultar servicio")
            }

            const producto = await respuesta.json() as Producto;
            if (producto.codigo !== codigo || typeof producto.nombre !== 'string' ||
                !Number.isFinite(producto.precio) || producto.precio < 0 ||
                !Number.isInteger(producto.stock) || producto.stock < 0) {
                throw new ServiceUnavailableException("Respuesta inválida del microservicio de productos");
            }
            return producto;

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }
            throw new ServiceUnavailableException("No se pudo conectar con el microservicio de productos");
        }
    }
}
