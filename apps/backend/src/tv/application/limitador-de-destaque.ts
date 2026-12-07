import { Injectable } from '@nestjs/common';
import { TV_RATE_LIMIT_POR_SEGUNDO } from '@repo/utils';
import { DestaqueRateLimitError } from '../domain/errors/destaque-rate-limit.error';

@Injectable()
export class LimitadorDeDestaque {
  private readonly janelas = new Map<string, number[]>();

  consumir(usuarioId: string, agora: number = Date.now()): void {
    const inicio = agora - 1000;
    const janela = (this.janelas.get(usuarioId) ?? []).filter(
      (instante) => instante > inicio,
    );
    if (janela.length >= TV_RATE_LIMIT_POR_SEGUNDO) {
      throw new DestaqueRateLimitError();
    }
    janela.push(agora);
    this.janelas.set(usuarioId, janela);
  }
}
