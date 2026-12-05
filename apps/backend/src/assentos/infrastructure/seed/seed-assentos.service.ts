import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import type { LayoutAssentoDto } from '@repo/utils';
import { ASSENTO_REPOSITORIO_PORT } from '../../application/ports/assento-repositorio.port';
import type { AssentoRepositorioPort } from '../../application/ports/assento-repositorio.port';

interface LayoutArquivo {
  assentos: LayoutAssentoDto[];
}

@Injectable()
export class SeedAssentosService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedAssentosService.name);

  constructor(
    @Inject(ASSENTO_REPOSITORIO_PORT)
    private readonly assentos: AssentoRepositorioPort,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.executar();
  }

  async executar(): Promise<void> {
    const layout = this.carregarLayout();
    const existentes = await this.assentos.listar({}, 1, 1000);
    const chaves = new Set(
      existentes.items.map((assento) => `${assento.fila}:${assento.numero}`),
    );

    const faltantes = layout.assentos.filter(
      (assento) => !chaves.has(`${assento.fila}:${assento.numero}`),
    );

    if (faltantes.length === 0) {
      this.logger.log('Carga de assentos já está sincronizada.');
      return;
    }

    await this.assentos.criarEmLote(
      faltantes.map((assento) => ({
        fila: assento.fila,
        numero: assento.numero,
        tipo: assento.tipo,
        preferencial: assento.preferencial,
        ultimoUsuarioId: null,
      })),
    );

    this.logger.log(
      `Carga de assentos concluída: ${faltantes.length} assentos criados.`,
    );
  }

  private carregarLayout(): LayoutArquivo {
    const caminho = join(__dirname, '..', 'data', 'layout-teatro-v1.json');
    return JSON.parse(readFileSync(caminho, 'utf8')) as LayoutArquivo;
  }
}
