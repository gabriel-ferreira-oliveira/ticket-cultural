import { Injectable, Logger } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import { ingressoDemoHabilitado } from '../../../ingressos/infrastructure/demo/ingresso-demo.config';
import type { CenarioTvDemoPort } from '../../application/ports/cenario-tv-demo.port';
import { tvDemoHabilitado } from '../demo/tv-demo.config';

interface CenarioTvDemoArquivo {
  ocupados: string[];
  bloqueados: string[];
}

@Injectable()
export class CenarioTvDemoAdapter implements CenarioTvDemoPort {
  private readonly logger = new Logger(CenarioTvDemoAdapter.name);
  private readonly habilitado = tvDemoHabilitado();
  private indisponiveis: Set<string> | null = null;

  estaIndisponivel(identificacao: string): boolean {
    if (!this.habilitado) return false;
    // Com a bilheteria demo ativa, o mapa da TV deve refletir apenas os
    // ingressos reais; o cenário extra deixaria a TV divergente do mapa.
    if (ingressoDemoHabilitado()) return false;
    if (!this.indisponiveis) {
      this.indisponiveis = this.carregar();
    }
    return this.indisponiveis.has(identificacao);
  }

  private carregar(): Set<string> {
    const caminho = join(__dirname, '..', 'demo', 'cenario-tv-demo.json');
    try {
      const cenario = JSON.parse(
        readFileSync(caminho, 'utf8'),
      ) as CenarioTvDemoArquivo;
      return new Set([...cenario.ocupados, ...cenario.bloqueados]);
    } catch (erro) {
      this.logger.warn(
        `Cenário demo não carregado em ${caminho}: ${
          erro instanceof Error ? erro.message : String(erro)
        }`,
      );
      return new Set();
    }
  }
}
