import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { db } from '../../prisma/db.js';
import { Factura } from '../../models/factura.model.js';
import { DetalleFactura } from '../../models/detalle-factura.model.js';
import { ClienteClienteServicio } from '../../services/cliente-cliente.service.js';
import { ProductoClienteServicio } from '../../services/producto-cliente.service.js';

type EntradaDetalle = { codigo?: unknown; cod_producto?: unknown; cantidad?: unknown };
type EntradaFactura = {
  codigo?: unknown; fecha?: unknown; cod_cliente?: unknown;
  descuento?: unknown; iva?: unknown; detalles_factura?: unknown;
};

function objeto(value: unknown, etiqueta: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new BadRequestException(`${etiqueta} debe ser un objeto`);
  }
  return value as Record<string, unknown>;
}

function enteroPositivo(value: unknown, etiqueta: string): number {
  const numero = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(numero) || numero < 1) throw new BadRequestException(`${etiqueta} debe ser un entero positivo`);
  return numero;
}

function monto(value: unknown, etiqueta: string, predeterminado = 0): number {
  const numero = value === undefined ? predeterminado : Number(value);
  if (!Number.isFinite(numero) || numero < 0) throw new BadRequestException(`${etiqueta} debe ser un número no negativo`);
  return Number(numero.toFixed(2));
}

function fechaValida(value: unknown): Date {
  const fecha = new Date(String(value));
  if (!value || Number.isNaN(fecha.getTime())) throw new BadRequestException('Fecha inválida');
  return fecha;
}

@Injectable()
export class FacturaService {
  constructor(
    private readonly clienteServicio: ClienteClienteServicio,
    private readonly productoServicio: ProductoClienteServicio,
  ) {}

  async crear(data: unknown) {
    const entrada = objeto(data, 'Factura') as EntradaFactura;
    if (typeof entrada.codigo !== 'string' || !entrada.codigo.trim()) {
      throw new BadRequestException('El código de factura es obligatorio');
    }
    const existente = await db.orm.Factura.where({ codigo: entrada.codigo }).first();
    if (existente) throw new ConflictException('Código de factura ya existente');

    const codCliente = enteroPositivo(entrada.cod_cliente, 'cod_cliente');
    await this.clienteServicio.consultar(codCliente);
    const detallesEntrada = entrada.detalles_factura ?? [];
    if (!Array.isArray(detallesEntrada)) throw new BadRequestException('detalles_factura debe ser una lista');
    const detalles: DetalleFactura[] = [];
    for (const detalle of detallesEntrada as EntradaDetalle[]) {
      detalles.push(await this.crearDetalle(detalle, detalles.length + 1));
    }

    const descuento = monto(entrada.descuento, 'descuento');
    const iva = monto(entrada.iva, 'iva');
    const resumen = this.calcularTotales(detalles, descuento, iva);
    return db.orm.Factura.create({
      codigo: entrada.codigo.trim(), fecha: fechaValida(entrada.fecha), cod_cliente: codCliente,
      ...resumen, detalles_factura: detalles,
    });
  }

  async listar() {
    return db.orm.Factura.all();
  }

  async consultar(codigo: string) {
    const factura = await db.orm.Factura.where({ codigo }).first();
    if (!factura) throw new NotFoundException('Factura no encontrada');
    return factura;
  }

  async actualizar(codigo: string, data: unknown) {
    const factura = await this.consultar(codigo);
    const entrada = objeto(data, 'Actualización');
    const permitidos = new Set(['fecha', 'cod_cliente', 'descuento', 'iva']);
    if (Object.keys(entrada).some((key) => !permitidos.has(key))) {
      throw new BadRequestException('Solo se pueden actualizar fecha, cod_cliente, descuento e iva');
    }

    const cambios: Record<string, unknown> = {};
    if (entrada.fecha !== undefined) cambios.fecha = fechaValida(entrada.fecha);
    if (entrada.cod_cliente !== undefined) {
      const codCliente = enteroPositivo(entrada.cod_cliente, 'cod_cliente');
      await this.clienteServicio.consultar(codCliente);
      cambios.cod_cliente = codCliente;
    }
    const descuento = monto(entrada.descuento, 'descuento', factura.descuento);
    const iva = monto(entrada.iva, 'iva', factura.iva);
    Object.assign(cambios, this.calcularTotales(factura.detalles_factura ?? [], descuento, iva));
    await db.orm.Factura.where({ codigo }).update(cambios);
    return this.consultar(codigo);
  }

  async eliminar(codigo: string) {
    await this.consultar(codigo);
    await db.orm.Factura.where({ codigo }).delete();
    return { mensaje: 'Factura eliminada' };
  }

  async agregarDetalle(codigo: string, data: unknown) {
    const factura = await this.consultar(codigo);
    const detalles: DetalleFactura[] = [...(factura.detalles_factura ?? [])];
    const siguienteCodigo = detalles.reduce((mayor, detalle) => Math.max(mayor, detalle.codigo), 0) + 1;
    detalles.push(await this.crearDetalle(objeto(data, 'Detalle') as EntradaDetalle, siguienteCodigo));
    return this.guardarDetalles(codigo, factura, detalles);
  }

  async actualizarDetalle(codigo: string, codigoDetalle: number, data: unknown) {
    if (!Number.isInteger(codigoDetalle) || codigoDetalle < 1) throw new BadRequestException('Código de detalle inválido');
    const factura = await this.consultar(codigo);
    const detalles: DetalleFactura[] = [...(factura.detalles_factura ?? [])];
    const index = detalles.findIndex((detalle) => detalle.codigo === codigoDetalle);
    if (index === -1) throw new NotFoundException('Detalle no encontrado');

    const entrada = objeto(data, 'Detalle') as EntradaDetalle;
    if (Object.keys(entrada).some((key) => !['cod_producto', 'cantidad'].includes(key))) {
      throw new BadRequestException('Solo se pueden actualizar cod_producto y cantidad');
    }
    const codProducto = entrada.cod_producto === undefined
      ? detalles[index].cod_producto : enteroPositivo(entrada.cod_producto, 'cod_producto');
    const cantidad = entrada.cantidad === undefined
      ? detalles[index].cantidad : enteroPositivo(entrada.cantidad, 'cantidad');
    const producto = await this.productoServicio.consultar(codProducto);
    detalles[index] = {
      codigo: codigoDetalle, cod_producto: codProducto, cantidad,
      subtotal: this.calcularSubtotal(producto.precio, cantidad),
    };
    return this.guardarDetalles(codigo, factura, detalles);
  }

  async eliminarDetalle(codigo: string, codigoDetalle: number) {
    if (!Number.isInteger(codigoDetalle) || codigoDetalle < 1) throw new BadRequestException('Código de detalle inválido');
    const factura = await this.consultar(codigo);
    const detalles: DetalleFactura[] = [...(factura.detalles_factura ?? [])];
    const restantes = detalles.filter((detalle) => detalle.codigo !== codigoDetalle);
    if (restantes.length === detalles.length) throw new NotFoundException('Detalle no encontrado');
    return this.guardarDetalles(codigo, factura, restantes);
  }

  private async crearDetalle(data: EntradaDetalle, codigo: number): Promise<DetalleFactura> {
    const entrada = objeto(data, 'Detalle') as EntradaDetalle;
    const codProducto = enteroPositivo(entrada.cod_producto, 'cod_producto');
    const cantidad = enteroPositivo(entrada.cantidad, 'cantidad');
    const producto = await this.productoServicio.consultar(codProducto);
    return { codigo, cod_producto: codProducto, cantidad, subtotal: this.calcularSubtotal(producto.precio, cantidad) };
  }

  private calcularTotales(detalles: readonly DetalleFactura[], descuento: number, iva: number) {
    const total = Number(detalles.reduce((suma, detalle) => suma + detalle.subtotal, 0).toFixed(2));
    if (descuento > total) throw new BadRequestException('El descuento no puede superar el subtotal');
    return { total, descuento, iva, total_a_pagar: Number((total - descuento + iva).toFixed(2)) };
  }

  private async guardarDetalles(codigo: string, factura: Factura, detalles: DetalleFactura[]) {
    const descuento = monto(factura.descuento, 'descuento');
    const iva = monto(factura.iva, 'iva');
    const resumen = this.calcularTotales(detalles, descuento, iva);
    await db.orm.Factura.where({ codigo }).update({ detalles_factura: detalles, ...resumen });
    return this.consultar(codigo);
  }

  public calcularSubtotal(precio: number, cantidad: number): number {
    if (!Number.isFinite(precio) || precio < 0) throw new BadRequestException('El precio del producto es inválido');
    if (!Number.isInteger(cantidad) || cantidad < 1) throw new BadRequestException('La cantidad debe ser un entero positivo');
    return Number((precio * cantidad).toFixed(2));
  }
}
