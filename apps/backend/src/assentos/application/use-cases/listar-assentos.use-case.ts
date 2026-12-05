import { FiltroAssentosDto } from '@repo/utils';
import { IdentificacaoAssento } from '../../domain/identificacao-assento';
import {
  AssentoRegistro,
  AssentoRepositorioPort,
} from '../ports/assento-repositorio.port';

export interface ListarAssentosResultado {
  items: AssentoRegistro[];
  total: number;
  page: number;
  limit: number;
}

export class ListarAssentos {
  constructor(private readonly assentos: AssentoRepositorioPort) {}

  async executar(filtro: FiltroAssentosDto): Promise<ListarAssentosResultado> {
    const page = filtro.page && filtro.page > 0 ? filtro.page : 1;
    const limit = filtro.limit && filtro.limit > 0 ? filtro.limit : 20;

    let fila: string | undefined;
    let numero: number | undefined;

    if (filtro.identificacao) {
      const identificacao = IdentificacaoAssento.criar(filtro.identificacao);
      fila = identificacao.fila;
      numero = identificacao.numero;
    }

    const resultado = await this.assentos.listar(
      {
        fila,
        numero,
        tipo: filtro.tipo,
      },
      page,
      limit,
    );

    return {
      items: resultado.items,
      total: resultado.total,
      page,
      limit,
    };
  }
}
