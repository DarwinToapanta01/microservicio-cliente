import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiErrorDto {
  @ApiProperty({ example: 400, description: 'Código HTTP de la respuesta' })
  statusCode!: number;

  @ApiProperty({ example: 'El código de factura es obligatorio', description: 'Detalle del error' })
  message!: string;

  @ApiProperty({ example: 'Bad Request', description: 'Nombre del tipo de error HTTP' })
  error!: string;
}

export class AgregarDetalleFacturaDto {
  @ApiProperty({ example: 1, description: 'Código del producto que se agregará' })
  cod_producto!: number;

  @ApiProperty({ example: 2, minimum: 1, description: 'Cantidad positiva de unidades' })
  cantidad!: number;
}

export class ActualizarDetalleFacturaDto {
  @ApiPropertyOptional({ example: 1, description: 'Nuevo código de producto para el detalle' })
  cod_producto?: number;

  @ApiPropertyOptional({ example: 3, minimum: 1, description: 'Nueva cantidad positiva de unidades' })
  cantidad?: number;
}

export class CrearFacturaDto {
  @ApiProperty({ example: 'FAC-001', description: 'Código único de factura' })
  codigo!: string;

  @ApiProperty({ example: '2026-12-05', description: 'Fecha aceptada por el constructor Date de JavaScript' })
  fecha!: string;

  @ApiProperty({ example: 1, minimum: 1, description: 'Código de un cliente existente' })
  cod_cliente!: number;

  @ApiPropertyOptional({ example: 0, minimum: 0, description: 'Importe de descuento; predeterminado 0' })
  descuento?: number;

  @ApiPropertyOptional({ example: 0, minimum: 0, description: 'Importe de IVA; predeterminado 0' })
  iva?: number;

  @ApiPropertyOptional({ type: [AgregarDetalleFacturaDto], description: 'Líneas de factura; si se omiten, se crea una lista vacía' })
  detalles_factura?: AgregarDetalleFacturaDto[];
}

export class ActualizarFacturaDto {
  @ApiPropertyOptional({ example: '2026-12-05', description: 'Nueva fecha aceptada por el constructor Date de JavaScript' })
  fecha?: string;

  @ApiPropertyOptional({ example: 1, minimum: 1, description: 'Código de un cliente existente' })
  cod_cliente?: number;

  @ApiPropertyOptional({ example: 5, minimum: 0, description: 'Nuevo importe de descuento' })
  descuento?: number;

  @ApiPropertyOptional({ example: 2.5, minimum: 0, description: 'Nuevo importe de IVA' })
  iva?: number;
}

export class DetalleFacturaResponseDto {
  @ApiProperty({ example: 1, description: 'Código secuencial del detalle dentro de la factura' })
  codigo!: number;

  @ApiProperty({ example: 1, description: 'Código del producto asociado' })
  cod_producto!: number;

  @ApiProperty({ example: 2, description: 'Cantidad de unidades' })
  cantidad!: number;

  @ApiProperty({ example: 50, description: 'Subtotal calculado como precio por cantidad' })
  subtotal!: number;
}

export class FacturaResponseDto {
  @ApiProperty({ example: 'FAC-001' })
  codigo!: string;

  @ApiProperty({ example: '2026-12-05T00:00:00.000Z', description: 'Fecha serializada en formato ISO 8601' })
  fecha!: string;

  @ApiProperty({ example: 1 })
  cod_cliente!: number;

  @ApiProperty({ example: 50, description: 'Suma de los subtotales de detalle' })
  total!: number;

  @ApiProperty({ example: 0, description: 'Importe de descuento' })
  descuento!: number;

  @ApiProperty({ example: 2.5, description: 'Importe de IVA' })
  iva!: number;

  @ApiProperty({ example: 52.5, description: 'Total menos descuento más IVA' })
  total_a_pagar!: number;

  @ApiProperty({ type: [DetalleFacturaResponseDto] })
  detalles_factura!: DetalleFacturaResponseDto[];
}
