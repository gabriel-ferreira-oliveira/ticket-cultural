import { Inject, Injectable } from '@nestjs/common';
import { ASSENTO_REPOSITORIO_PORT } from '../../application/ports/assento-repositorio.port';
import type { AssentoRepositorioPort } from '../../application/ports/assento-repositorio.port';
import type {
  AssentoEmissaoPort,
  AssentoEmissaoRegistro,
} from '../../application/ports/assento-emissao.port';
import { BLOQUEIO_REPOSITORIO_PORT } from '../../application/ports/bloqueio-assento-repositorio.port';
import type { BloqueioAssentoRepositorioPort } from '../../application/ports/bloqueio-assento-repositorio.port';
import { INGRESSO_CONSULTA_PORT } from '../../application/ports/ingresso-consulta.port';
import type { IngressoConsultaPort } from '../../application/ports/ingresso-consulta.port';

@Injectable()
export class AssentoEmissaoAdapter implements AssentoEmissaoPort {
  constructor(
    @Inject(ASSENTO_REPOSITORIO_PORT)
    private readonly assentos: AssentoRepositorioPort,
    @Inject(BLOQUEIO_REPOSITORIO_PORT)
    private readonly bloqueios: BloqueioAssentoRepositorioPort,
    @Inject(INGRESSO_CONSULTA_PORT)
    private readonly ingressos: IngressoConsultaPort,
  ) {}

  async carregarParaEmissao(
    eventoId: string,
    assentoIds: string[],
  ): Promise<AssentoEmissaoRegistro[]> {
    const assentos = await this.assentos.carregarParaEmissao(assentoIds);
    const [bloqueios, ocupados] = await Promise.all([
      this.bloqueios.listarVigentes(eventoId),
      this.ingressos.buscarAssentosComIngressoValidoNoEscopo(
        assentoIds,
        eventoId,
      ),
    ]);

    const bloqueados = new Set(
      bloqueios.map((bloqueio) => bloqueio.assentoId),
    );

    return assentos.map((assento) => ({
      id: assento.id,
      fila: assento.fila,
      numero: assento.numero,
      tipo: assento.tipo,
      preferencial: assento.preferencial,
      bloqueado: bloqueados.has(assento.id),
      ocupado: ocupados.has(assento.id),
    }));
  }
}
