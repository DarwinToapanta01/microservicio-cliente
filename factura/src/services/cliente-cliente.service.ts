import { HttpException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';

export interface ClienteRemoto {
  codigo: number;
  nombre: string;
  correo: string;
}

@Injectable()
export class ClienteClienteServicio {
  private readonly url = (process.env.CLIENTES_URL ?? 'http://servicio-cliente:3001/api/clientes').replace(/\/$/, '');

  async consultar(codigo: number): Promise<ClienteRemoto> {
    try {
      const respuesta = await fetch(`${this.url}/${codigo}`, { signal: AbortSignal.timeout(5000) });
      if (respuesta.status === 404) throw new NotFoundException('Cliente no encontrado');
      if (!respuesta.ok) throw new ServiceUnavailableException('Error al consultar servicio de clientes');
      const cliente = await respuesta.json() as ClienteRemoto;
      if (cliente.codigo !== codigo || typeof cliente.nombre !== 'string' || typeof cliente.correo !== 'string') {
        throw new ServiceUnavailableException('Respuesta inválida del microservicio de clientes');
      }
      return cliente;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException('No se pudo conectar con el microservicio de clientes');
    }
  }
}
