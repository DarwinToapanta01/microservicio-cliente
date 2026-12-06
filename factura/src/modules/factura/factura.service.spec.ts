import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';

vi.mock('../../prisma/db.js', () => ({
  db: { orm: { Factura: { where: vi.fn(), create: vi.fn(), all: vi.fn() } } },
}));

import { db } from '../../prisma/db.js';
import { FacturaService } from './factura.service.js';

describe('FacturaService', () => {
  let service: FacturaService;
  let guardada: any;
  const cliente = { consultar: vi.fn(async () => ({ codigo: 4, nombre: 'Ana', correo: 'ana@example.com' })) };
  const producto = { consultar: vi.fn(async (codigo: number) => ({ codigo, nombre: 'Producto', precio: 12.5, stock: 10 })) };

  beforeEach(() => {
    vi.clearAllMocks();
    guardada = null;
    (db.orm.Factura.where as any).mockImplementation(() => ({
      first: async () => guardada ? structuredClone(guardada) : null,
      update: async (changes: any) => { Object.assign(guardada, changes); return structuredClone(guardada); },
      delete: async () => { guardada = null; },
    }));
    (db.orm.Factura.create as any).mockImplementation(async (data: any) => {
      guardada = structuredClone(data);
      return structuredClone(guardada);
    });
    service = new FacturaService(cliente as any, producto as any);
  });

  it('checks client and product and calculates totals on creation', async () => {
    const factura = await service.crear({
      codigo: 'F-1', fecha: '2026-12-05', cod_cliente: 4, descuento: 2, iva: 1,
      detalles_factura: [{ cod_producto: 8, cantidad: 2 }],
    }) as any;
    expect(cliente.consultar).toHaveBeenCalledWith(4);
    expect(producto.consultar).toHaveBeenCalledWith(8);
    expect(factura.detalles_factura[0]).toMatchObject({ codigo: 1, subtotal: 25 });
    expect(factura).toMatchObject({ total: 25, descuento: 2, iva: 1, total_a_pagar: 24 });
  });

  it('updates the first detail and recalculates the total', async () => {
    guardada = {
      codigo: 'F-2', fecha: new Date('2026-12-05'), cod_cliente: 4,
      total: 25, descuento: 0, iva: 0, total_a_pagar: 25,
      detalles_factura: [{ codigo: 1, cod_producto: 8, cantidad: 2, subtotal: 25 }],
    };
    const factura = await service.actualizarDetalle('F-2', 1, { cantidad: 3 }) as any;
    expect(factura.detalles_factura[0].subtotal).toBe(37.5);
    expect(factura.total_a_pagar).toBe(37.5);
  });

  it('rejects invalid quantities and missing details', async () => {
    guardada = {
      codigo: 'F-3', fecha: new Date('2026-12-05'), cod_cliente: 4,
      total: 0, descuento: 0, iva: 0, total_a_pagar: 0, detalles_factura: [],
    };
    await expect(service.agregarDetalle('F-3', { cod_producto: 1, cantidad: 0 })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.eliminarDetalle('F-3', 1)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deletes an existing detail and recalculates the total', async () => {
    guardada = {
      codigo: 'F-4', fecha: new Date('2026-12-05'), cod_cliente: 4,
      total: 25, descuento: 0, iva: 0, total_a_pagar: 25,
      detalles_factura: [{ codigo: 1, cod_producto: 8, cantidad: 2, subtotal: 25 }],
    };
    const factura = await service.eliminarDetalle('F-4', 1) as any;
    expect(factura.detalles_factura).toHaveLength(0);
    expect(factura).toMatchObject({ total: 0, total_a_pagar: 0 });
  });
});
