import { Controller, Body, Get, Post, Patch, Delete, Param } from '@nestjs/common';
import {
    ApiBadRequestResponse, ApiBody, ApiConflictResponse, ApiCreatedResponse,
    ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiResponse, ApiTags,
} from '@nestjs/swagger';
import {
    AgregarDetalleFacturaDto, ApiErrorDto, CrearFacturaDto,
    FacturaResponseDto, ActualizarDetalleFacturaDto, ActualizarFacturaDto,
} from './factura.dto.js';
import { FacturaService } from './factura.service.js';

@ApiTags('facturas')
@Controller('facturas')
export class FacturaController {
    constructor(private readonly facturaService: FacturaService) { }

    @Get()
    @ApiOperation({ summary: 'Listar facturas', description: 'Devuelve todas las facturas registradas.' })
    @ApiOkResponse({ description: 'Lista de facturas', type: FacturaResponseDto, isArray: true })
    listar() {
        return this.facturaService.listar();
    }

    @Get(':codigo')
    @ApiOperation({ summary: 'Consultar factura', description: 'Busca una factura por su código y devuelve sus detalles.' })
    @ApiParam({ name: 'codigo', description: 'Código de la factura', type: String, example: 'FAC-001' })
    @ApiOkResponse({ description: 'Factura encontrada', type: FacturaResponseDto })
    @ApiNotFoundResponse({ description: 'No existe la factura', type: ApiErrorDto })
    consultar(@Param('codigo') codigo: string) {
        return this.facturaService.consultar(codigo);
    }

    @Post()
    @ApiOperation({ summary: 'Crear factura', description: 'Registra una factura y consulta cliente y productos para calcular sus importes.' })
    @ApiBody({ type: CrearFacturaDto })
    @ApiCreatedResponse({ description: 'Factura creada', type: FacturaResponseDto })
    @ApiBadRequestResponse({ description: 'Datos de factura, fecha, montos o detalles inválidos', type: ApiErrorDto })
    @ApiConflictResponse({ description: 'Ya existe una factura con ese código', type: ApiErrorDto })
    @ApiNotFoundResponse({ description: 'El cliente o alguno de los productos no existe', type: ApiErrorDto })
    @ApiResponse({ status: 503, description: 'No se pudo consultar Cliente o Producto', type: ApiErrorDto })
    crear(@Body() data: unknown) {
        return this.facturaService.crear(data);
    }

    @Patch(':codigo')
    @ApiOperation({ summary: 'Actualizar factura', description: 'Actualiza fecha, cliente, descuento o IVA; los campos omitidos se conservan.' })
    @ApiParam({ name: 'codigo', description: 'Código de la factura', type: String, example: 'FAC-001' })
    @ApiBody({ type: ActualizarFacturaDto })
    @ApiOkResponse({ description: 'Factura actualizada', type: FacturaResponseDto })
    @ApiBadRequestResponse({ description: 'Campos o importes inválidos', type: ApiErrorDto })
    @ApiNotFoundResponse({ description: 'No existe la factura o el cliente indicado', type: ApiErrorDto })
    @ApiResponse({ status: 503, description: 'No se pudo consultar el microservicio Cliente', type: ApiErrorDto })
    actualizar(
        @Param('codigo') codigo: string,
        @Body() data: unknown
    ) {
        return this.facturaService.actualizar(codigo, data);
    }

    @Delete(':codigo')
    @ApiOperation({ summary: 'Eliminar factura', description: 'Elimina una factura existente.' })
    @ApiParam({ name: 'codigo', description: 'Código de la factura', type: String, example: 'FAC-001' })
    @ApiOkResponse({ description: 'Factura eliminada', schema: { type: 'object', properties: { mensaje: { type: 'string', example: 'Factura eliminada' } } } })
    @ApiNotFoundResponse({ description: 'No existe la factura', type: ApiErrorDto })
    eliminar(@Param('codigo') codigo: string) {
        return this.facturaService.eliminar(codigo);
    }

    //DETALLES FACTURA

    @Post(':codigo/detalles')
    @ApiOperation({ summary: 'Agregar detalle a factura', description: 'Agrega una línea consultando el producto y calcula su subtotal y los totales de la factura.' })
    @ApiParam({ name: 'codigo', description: 'Código de la factura', type: String, example: 'FAC-001' })
    @ApiBody({ type: AgregarDetalleFacturaDto })
    @ApiCreatedResponse({ description: 'Detalle agregado; devuelve la factura actualizada', type: FacturaResponseDto })
    @ApiBadRequestResponse({ description: 'Código de producto o cantidad inválidos', type: ApiErrorDto })
    @ApiNotFoundResponse({ description: 'No existe la factura o el producto indicado', type: ApiErrorDto })
    @ApiResponse({ status: 503, description: 'No se pudo consultar el microservicio Producto', type: ApiErrorDto })
    agregarDetalle(
        @Param('codigo') codigo: string, @Body() data: unknown) {
        return this.facturaService.agregarDetalle(codigo, data);
    }

    @Patch(':codigo/detalles/:codigoDetalle')
    @ApiOperation({ summary: 'Actualizar detalle de factura', description: 'Actualiza el producto o la cantidad de una línea existente.' })
    @ApiParam({ name: 'codigo', description: 'Código de la factura', type: String, example: 'FAC-001' })
    @ApiParam({ name: 'codigoDetalle', description: 'Código entero positivo del detalle', type: String, example: '1' })
    @ApiBody({ type: ActualizarDetalleFacturaDto })
    @ApiOkResponse({ description: 'Detalle actualizado; devuelve la factura actualizada', type: FacturaResponseDto })
    @ApiBadRequestResponse({ description: 'Código de detalle, producto o cantidad inválidos', type: ApiErrorDto })
    @ApiNotFoundResponse({ description: 'No existe la factura, el detalle o el producto indicado', type: ApiErrorDto })
    @ApiResponse({ status: 503, description: 'No se pudo consultar el microservicio Producto', type: ApiErrorDto })
    actualizarDetalle(
        @Param('codigo') codigo: string,
        @Param('codigoDetalle') codigoDetalle: string,
        @Body() data: unknown
    ) {
        return this.facturaService.actualizarDetalle(codigo, Number(codigoDetalle), data);
    }

    @Delete(':codigo/detalles/:codigoDetalle')
    @ApiOperation({ summary: 'Eliminar detalle de factura', description: 'Elimina una línea existente y recalcula los totales.' })
    @ApiParam({ name: 'codigo', description: 'Código de la factura', type: String, example: 'FAC-001' })
    @ApiParam({ name: 'codigoDetalle', description: 'Código entero positivo del detalle', type: String, example: '1' })
    @ApiOkResponse({ description: 'Detalle eliminado; devuelve la factura actualizada', type: FacturaResponseDto })
    @ApiBadRequestResponse({ description: 'Código de detalle inválido', type: ApiErrorDto })
    @ApiNotFoundResponse({ description: 'No existe la factura o el detalle indicado', type: ApiErrorDto })
    eliminarDetalle(
        @Param('codigo') codigo: string,
        @Param('codigoDetalle') codigoDetalle: string
    ) {
        return this.facturaService.eliminarDetalle(codigo, +codigoDetalle);
    }
}
