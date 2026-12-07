import { Injectable } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import type { LayoutAssentoDto } from '@repo/utils';

export interface LayoutTeatroArquivo {
  versao: string;
  capacidade: number;
  capacidadePorTipo: Record<string, number>;
  assentos: LayoutAssentoDto[];
}

@Injectable()
export class LayoutTeatroService {
  private cache: LayoutTeatroArquivo | null = null;

  carregar(): LayoutTeatroArquivo {
    if (!this.cache) {
      const caminho = join(__dirname, '..', 'data', 'layout-teatro-v1.json');
      this.cache = JSON.parse(
        readFileSync(caminho, 'utf8'),
      ) as LayoutTeatroArquivo;
    }
    return this.cache;
  }

  listarAssentos(): LayoutAssentoDto[] {
    return this.carregar().assentos;
  }
}
