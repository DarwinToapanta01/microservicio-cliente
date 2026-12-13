import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");

  const swaggerConfig = new DocumentBuilder()
    .setTitle('API del microservicio Factura')
    .setDescription('API REST para administrar facturas y sus detalles.')
    .setVersion('1.0.0')
    .addTag('facturas', 'Operaciones de facturas y detalles.')
    .addTag('servicio', 'Estado del microservicio.')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'docs-json',
    useGlobalPrefix: false,
  });

  await app.listen(process.env.PORT ?? 3003, '0.0.0.0');
}
await bootstrap();
