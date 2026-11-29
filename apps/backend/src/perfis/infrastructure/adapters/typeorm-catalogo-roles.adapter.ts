import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { CatalogoRolesPort } from '../../application/ports/catalogo-roles.port';
import { FuncionalidadeCatalogo } from '../../domain/catalogo-roles';
import { Funcionalidade } from '../../entities/funcionalidade.entity';

@Injectable()
export class TypeOrmCatalogoRolesAdapter implements CatalogoRolesPort {
  constructor(
    @InjectRepository(Funcionalidade)
    private readonly funcRepo: Repository<Funcionalidade>,
  ) {}

  async listar(): Promise<FuncionalidadeCatalogo[]> {
    const funcs = await this.funcRepo.find({
      where: { deletedAt: IsNull() },
      relations: ['acoes'],
      order: { nome: 'ASC' },
    });

    return [...funcs]
      .sort((a, b) => a.nome.localeCompare(b.nome))
      .map((f) => {
        const activeAcoes = (f.acoes || [])
          .filter((a) => a.deletedAt === null)
          .sort((a, b) => a.acao.localeCompare(b.acao))
          .map((a) => ({
            id: a.id,
            acao: a.acao,
            role: `${f.nome}:${a.acao}`,
          }));

        return {
          id: f.id,
          nome: f.nome,
          acoes: activeAcoes,
        };
      });
  }
}
