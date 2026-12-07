import type { FiltroBloqueiosDto } from '@repo/utils';
import { BloqueioAssentoRepositorioPort } from '../ports/bloqueio-assento-repositorio.port';
import type { BloqueioRegistro } from '../ports/bloqueio-assento-repositorio.port';

export interface ListarBloqueiosResultado {
  items: BloqueioRegistro[];
  total: number;
  page: number;
  limit: number;
}

export class ListarBloqueios {
  constructor(private readonly bloqueios: BloqueioAssentoRepositorioPort) {}

  async executar(
    filtro: FiltroBloqueiosDto,
  ): Promise<ListarBloqueiosResultado> {
    const page = filtro.page && filtro.page > 0 ? filtro.page : 1;
    const limit = filtro.limit && filtro.limit > 0 ? filtro.limit : 20;

    const resultado = await this.bloqueios.listar(
      {
        eventoId: filtro.eventoId,
        assentoId: filtro.assentoId,
        ativo: filtro.ativo,
      },
      page,
      limit,
    );

    return { ...resultado, page, limit };
  }
}
