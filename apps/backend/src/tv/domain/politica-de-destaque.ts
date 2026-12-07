import {
  TV_DESTAQUE_TTL_MS,
  TV_LIMITE_ASSENTOS,
  TV_LIMITE_USUARIOS,
  type DestaqueTvDto,
} from '@repo/utils';
import { DestaqueLimiteError } from './errors/destaque-limite.error';

interface DestaqueInterno {
  usuarioId: string;
  eventoId: string;
  assentos: Set<string>;
  atualizadoEm: number;
  expiraEm: number;
  sequencia: number;
}

export interface ResultadoDestaque {
  eventoId: string;
  destaque: DestaqueTvDto;
  mudou: boolean;
}

export class PoliticaDeDestaque {
  private readonly porUsuario = new Map<string, DestaqueInterno>();
  private sequencia = 0;

  atualizar(
    usuarioId: string,
    eventoId: string,
    assentoIds: readonly string[],
    agora: number,
  ): ResultadoDestaque {
    this.removerExpirados(agora);
    const assentos = this.normalizar(assentoIds);
    if (assentos.length > TV_LIMITE_ASSENTOS) {
      throw new DestaqueLimiteError();
    }
    if (assentos.length === 0) {
      const removido = this.remover(usuarioId, eventoId, agora);
      return (
        removido ?? {
          eventoId,
          destaque: this.snapshot(eventoId, agora),
          mudou: false,
        }
      );
    }

    const existente = this.porUsuario.get(usuarioId);
    if (existente && existente.eventoId === eventoId) {
      if (this.mesmoConjunto(existente.assentos, assentos)) {
        existente.expiraEm = agora + TV_DESTAQUE_TTL_MS;
        return {
          eventoId,
          destaque: this.snapshot(eventoId, agora),
          mudou: false,
        };
      }
      existente.assentos = new Set(assentos);
      existente.atualizadoEm = agora;
      existente.expiraEm = agora + TV_DESTAQUE_TTL_MS;
      existente.sequencia = ++this.sequencia;
      return {
        eventoId,
        destaque: this.snapshot(eventoId, agora),
        mudou: true,
      };
    }

    if (existente) {
      this.porUsuario.delete(usuarioId);
    }

    const doEvento = this.doEvento(eventoId);
    if (doEvento.length >= TV_LIMITE_USUARIOS) {
      const maisAntigo = doEvento.reduce((anterior, atual) =>
        anterior.atualizadoEm <= atual.atualizadoEm ? anterior : atual,
      );
      this.porUsuario.delete(maisAntigo.usuarioId);
    }

    this.porUsuario.set(usuarioId, {
      usuarioId,
      eventoId,
      assentos: new Set(assentos),
      atualizadoEm: agora,
      expiraEm: agora + TV_DESTAQUE_TTL_MS,
      sequencia: ++this.sequencia,
    });

    return {
      eventoId,
      destaque: this.snapshot(eventoId, agora),
      mudou: true,
    };
  }

  remover(
    usuarioId: string,
    eventoId: string,
    agora: number,
  ): ResultadoDestaque | null {
    const existente = this.porUsuario.get(usuarioId);
    if (!existente || existente.eventoId !== eventoId) {
      return null;
    }
    this.porUsuario.delete(usuarioId);
    return {
      eventoId,
      destaque: this.snapshot(eventoId, agora),
      mudou: true,
    };
  }

  expirar(agora: number): ResultadoDestaque[] {
    const eventos = new Set<string>();
    for (const [usuarioId, destaque] of this.porUsuario) {
      if (destaque.expiraEm <= agora) {
        eventos.add(destaque.eventoId);
        this.porUsuario.delete(usuarioId);
      }
    }
    return [...eventos].map((eventoId) => ({
      eventoId,
      destaque: this.snapshot(eventoId, agora),
      mudou: true,
    }));
  }

  snapshot(eventoId: string, agora: number): DestaqueTvDto {
    this.removerExpirados(agora);
    const doEvento = this.doEvento(eventoId);
    const assentos = new Set<string>();
    for (const destaque of doEvento) {
      for (const assento of destaque.assentos) {
        assentos.add(assento);
      }
    }
    const atual =
      doEvento.length === 0
        ? null
        : doEvento.reduce((anterior, candidato) => {
            if (candidato.atualizadoEm > anterior.atualizadoEm)
              return candidato;
            if (
              candidato.atualizadoEm === anterior.atualizadoEm &&
              candidato.sequencia > anterior.sequencia
            ) {
              return candidato;
            }
            return anterior;
          });
    return {
      assentos: [...assentos].sort(),
      selecaoAtual: atual ? [...atual.assentos].sort() : [],
      atualizadoEm: new Date(atual?.atualizadoEm ?? agora).toISOString(),
    };
  }

  private doEvento(eventoId: string): DestaqueInterno[] {
    return [...this.porUsuario.values()].filter(
      (destaque) => destaque.eventoId === eventoId,
    );
  }

  private removerExpirados(agora: number): void {
    for (const [usuarioId, destaque] of this.porUsuario) {
      if (destaque.expiraEm <= agora) {
        this.porUsuario.delete(usuarioId);
      }
    }
  }

  private normalizar(assentoIds: readonly string[]): string[] {
    return [...new Set(assentoIds.map((id) => id.trim()).filter(Boolean))];
  }

  private mesmoConjunto(
    atual: ReadonlySet<string>,
    novo: readonly string[],
  ): boolean {
    if (atual.size !== novo.length) return false;
    return novo.every((id) => atual.has(id));
  }
}
