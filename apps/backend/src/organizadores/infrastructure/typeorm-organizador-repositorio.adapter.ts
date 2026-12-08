import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Raw, Repository } from 'typeorm';
import { Organizador } from '../organizador.entity';
import {
  CampoUnicoOrganizador,
  OrganizadorRepositorioPort,
} from '../application/ports/organizador-repositorio.port';
import { CreateOrganizadorDto } from '../dto/organizador.dto';

@Injectable()
export class TypeOrmOrganizadorRepositorioAdapter implements OrganizadorRepositorioPort {
  constructor(
    @InjectRepository(Organizador)
    private readonly repositorio: Repository<Organizador>,
  ) {}

  existeCampoUnico(
    campo: CampoUnicoOrganizador,
    valor: string,
    excluirId?: string,
  ): Promise<boolean> {
    return this.repositorio.exists({
      where: {
        [campo]: Raw((alias) => `LOWER(${alias}) = LOWER(:valor)`, {
          valor: valor.trim(),
        }),
        deletedAt: IsNull(),
        ...(excluirId ? { id: Not(excluirId) } : {}),
      },
      withDeleted: true,
    });
  }

  async criar(
    input: CreateOrganizadorDto,
    usuarioId: number | null,
  ): Promise<Organizador> {
    const organizador = this.repositorio.create({
      ...input,
      ativo: true,
      ultimoUsuarioId: usuarioId,
    });
    return this.repositorio.save(organizador);
  }

  buscarPorId(
    id: string,
    incluirExcluido = false,
  ): Promise<Organizador | null> {
    return this.repositorio.findOne({
      where: { id },
      withDeleted: incluirExcluido,
    });
  }

  async editar(
    id: string,
    version: number,
    input: Partial<CreateOrganizadorDto>,
    usuarioId: number | null,
  ): Promise<Organizador | null> {
    const resultado = await this.repositorio.update(
      { id, version, deletedAt: IsNull() },
      { ...input, ultimoUsuarioId: usuarioId },
    );
    if (!resultado.affected) {
      return null;
    }
    return this.buscarPorId(id);
  }

  async excluir(
    id: string,
    version: number,
    usuarioId: number | null,
  ): Promise<boolean> {
    const resultado = await this.repositorio.update(
      { id, version, deletedAt: IsNull() },
      { ativo: false, deletedAt: new Date(), ultimoUsuarioId: usuarioId },
    );
    return Boolean(resultado.affected);
  }

  async reativar(
    id: string,
    version: number,
    usuarioId: number | null,
  ): Promise<Organizador | null> {
    const resultado = await this.repositorio.update(
      { id, version, deletedAt: Not(IsNull()) },
      { ativo: true, deletedAt: null, ultimoUsuarioId: usuarioId },
    );
    if (!resultado.affected) {
      return null;
    }
    return this.buscarPorId(id);
  }

  async listarAtivos(): Promise<Organizador[]> {
    return this.repositorio.find({
      where: { ativo: true, deletedAt: IsNull() },
      order: { nome: 'ASC' },
    });
  }

  async listarDesativados(): Promise<Organizador[]> {
    return this.repositorio.find({
      where: { ativo: false, deletedAt: Not(IsNull()) },
      withDeleted: true,
      order: { nome: 'ASC' },
    });
  }

  estaAtivo(id: string): Promise<boolean> {
    return this.repositorio.exists({
      where: { id, ativo: true, deletedAt: IsNull() },
    });
  }
}
