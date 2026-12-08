import { Injectable } from '@nestjs/common';
import { CrudRegistroLeituraPort } from '../../../common/crud/application/ports/crud-registro-leitura.port';
import { BuscarEventoUseCase } from '../../application/use-cases/buscar-evento.use-case';
import { Evento } from '../../entities/evento.entity';

@Injectable()
export class EventoCrudRegistroLeituraAdapter
  implements CrudRegistroLeituraPort<Evento>
{
  constructor(private readonly buscarEvento: BuscarEventoUseCase) {}

  async buscarPorId(id: string): Promise<Evento | null> {
    try {
      return await this.buscarEvento.executar(id);
    } catch (erro) {
      if (erro instanceof Error && erro.name === 'EventoNaoEncontradoErro') {
        return null;
      }
      throw erro;
    }
  }
}
