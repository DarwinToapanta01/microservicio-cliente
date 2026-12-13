import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import request from 'supertest';
import type { INestApplication } from '@nestjs/common';
import { AppController } from '../../app.controller.js';
import { AppService } from '../../app.service.js';
import { FacturaController } from './factura.controller.js';
import { FacturaService } from './factura.service.js';

describe('OpenAPI de Factura', () => {
  let app: INestApplication;
  let document: ReturnType<typeof SwaggerModule.createDocument>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [FacturaController, AppController],
      providers: [AppService, { provide: FacturaService, useValue: {} }],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    const config = new DocumentBuilder()
      .setTitle('API del microservicio Factura')
      .setDescription('API REST para administrar facturas y sus detalles.')
      .setVersion('1.0.0')
      .addTag('facturas')
      .addTag('servicio')
      .build();
    document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document, {
      jsonDocumentUrl: 'docs-json',
      useGlobalPrefix: false,
    });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('incluye las ocho operaciones de factura y detalle con códigos de respuesta', () => {
    const paths = document.paths;
    expect(paths).toHaveProperty('/api');
    expect(paths['/api']).toHaveProperty('get');
    expect(paths['/api/facturas']).toHaveProperty('get');
    expect(paths['/api/facturas']).toHaveProperty('post');
    expect(paths['/api/facturas/{codigo}']).toMatchObject({ get: expect.any(Object), patch: expect.any(Object), delete: expect.any(Object) });
    expect(paths['/api/facturas/{codigo}/detalles']).toHaveProperty('post');
    expect(paths['/api/facturas/{codigo}/detalles/{codigoDetalle}']).toMatchObject({ patch: expect.any(Object), delete: expect.any(Object) });

    expect(paths['/api/facturas'].post.responses).toHaveProperty('201');
    expect(paths['/api/facturas'].post.responses).toHaveProperty('400');
    expect(paths['/api/facturas'].post.responses).toHaveProperty('409');
    expect(paths['/api/facturas/{codigo}'].get.responses).toHaveProperty('404');
    expect(paths['/api/facturas/{codigo}/detalles'].post.responses).toHaveProperty('503');
  });

  it('incluye los esquemas de request y response documentados', () => {
    const schemas = document.components?.schemas ?? {};
    expect(schemas).toHaveProperty('CrearFacturaDto');
    expect(schemas).toHaveProperty('ActualizarFacturaDto');
    expect(schemas).toHaveProperty('AgregarDetalleFacturaDto');
    expect(schemas).toHaveProperty('ActualizarDetalleFacturaDto');
    expect(schemas).toHaveProperty('FacturaResponseDto');
    expect(schemas).toHaveProperty('DetalleFacturaResponseDto');
    expect(schemas).toHaveProperty('ApiErrorDto');
    expect(document.paths['/api/facturas']?.post?.requestBody).toBeDefined();
    expect(document.paths['/api/facturas/{codigo}/detalles/{codigoDetalle}']?.patch?.requestBody).toBeDefined();
  });

  it('publica Swagger UI en /docs y JSON en /docs-json', async () => {
    const ui = await request(app.getHttpServer()).get('/docs');
    const json = await request(app.getHttpServer()).get('/docs-json');

    expect(ui.status).toBe(200);
    expect(ui.headers['content-type']).toContain('text/html');
    expect(json.status).toBe(200);
    expect(json.body.info.title).toBe('API del microservicio Factura');
  });
});
