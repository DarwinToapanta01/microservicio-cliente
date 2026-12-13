import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service.js';

@ApiTags('servicio')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Comprobar estado del servicio', description: 'Devuelve el mensaje de disponibilidad del microservicio.' })
  @ApiOkResponse({ description: 'Microservicio disponible', type: String, example: 'Hello World!' })
  getHello(): string {
    return this.appService.getHello();
  }
}
