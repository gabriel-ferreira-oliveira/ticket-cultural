import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import {
  CodigoRecuperacao,
  RecuperacaoSenhaPort,
} from '../../application/ports/recuperacao-senha.port';
import { RecuperacaoSenha } from '../entities/recuperacao-senha.entity';

@Injectable()
export class TypeOrmRecuperacaoSenhaAdapter implements RecuperacaoSenhaPort {
  constructor(
    @InjectRepository(RecuperacaoSenha)
    private readonly repositorio: Repository<RecuperacaoSenha>,
  ) {}

  async invalidarAtivos(usuarioId: number): Promise<void> {
    await this.repositorio.update(
      { usuarioId, usadoEm: IsNull() },
      { usadoEm: new Date() },
    );
  }

  async criar(
    usuarioId: number,
    codigoHash: string,
    expiraEm: Date,
  ): Promise<void> {
    await this.repositorio.save(
      this.repositorio.create({
        usuarioId,
        codigoHash,
        expiraEm,
        tentativas: 0,
        usadoEm: null,
      }),
    );
  }

  async buscarAtivo(usuarioId: number): Promise<CodigoRecuperacao | null> {
    const codigo = await this.repositorio.findOne({
      where: { usuarioId, usadoEm: IsNull() },
      order: { createdAt: 'DESC' },
    });

    return codigo
      ? {
          id: codigo.id,
          usuarioId: codigo.usuarioId,
          codigoHash: codigo.codigoHash,
          expiraEm: codigo.expiraEm,
          tentativas: codigo.tentativas,
          usadoEm: codigo.usadoEm,
        }
      : null;
  }

  async incrementarTentativas(id: string): Promise<number> {
    const resultado = await this.repositorio
      .createQueryBuilder()
      .update(RecuperacaoSenha)
      .set({ tentativas: () => '"tentativas" + 1' })
      .where('id = :id', { id })
      .returning(['tentativas'])
      .execute();

    const atualizado = resultado.raw?.[0] as
      | { tentativas?: number }
      | undefined;
    return atualizado?.tentativas ?? 0;
  }

  async marcarUsado(id: string): Promise<void> {
    await this.repositorio.update(id, { usadoEm: new Date() });
  }
}
