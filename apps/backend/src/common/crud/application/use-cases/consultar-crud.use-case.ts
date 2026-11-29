import { HttpStatus } from '@nestjs/common';
import {
  CrudFormSchemaDto,
  CrudResourceMetaDto,
  PageResult,
  SearchFilterConfigDto,
} from '@repo/utils';
import { BusinessException } from '../../../exceptions/business.exception';
import { BaseEntity } from '../../base.entity';
import { AuthenticatedUser } from '../../crud.types';
import { CrudLeituraPort } from '../ports/crud-leitura.port';
import { CrudPermissoesPort } from '../ports/crud-permissoes.port';
import { CrudRegistroLeituraPort } from '../ports/crud-registro-leitura.port';
import { MascaraCrudPort } from '../ports/mascara-crud.port';

export class ConsultarCrud<E extends BaseEntity> implements CrudLeituraPort<E> {
  constructor(
    private readonly leitura: CrudLeituraPort<E>,
    private readonly registro: CrudRegistroLeituraPort<E>,
    private readonly permissoes: CrudPermissoesPort,
    private readonly mascara: MascaraCrudPort<E>,
  ) {}

  findAll(
    rawQuery: Record<string, unknown>,
    user: AuthenticatedUser | null,
  ): Promise<PageResult<E>> {
    return this.leitura.findAll(rawQuery, user);
  }

  async findOne(id: string, user: AuthenticatedUser | null): Promise<E> {
    const roles = user
      ? await this.permissoes.obterRoles(user.id)
      : new Set<string>();

    const entity = await this.registro.buscarPorId(id);
    if (!entity || entity.deletedAt) {
      throw new BusinessException(
        'Registro não encontrado',
        'RESOURCE_NOT_FOUND',
        HttpStatus.NOT_FOUND,
      );
    }

    return this.mascara.apply(entity, roles);
  }

  getMeta(user: AuthenticatedUser | null): Promise<CrudResourceMetaDto> {
    return this.leitura.getMeta(user);
  }

  getFilterMeta(
    user: AuthenticatedUser | null,
  ): Promise<SearchFilterConfigDto> {
    return this.leitura.getFilterMeta(user);
  }

  getFormMeta(user: AuthenticatedUser | null): Promise<{
    createForm: CrudFormSchemaDto;
    updateForm: CrudFormSchemaDto;
  }> {
    return this.leitura.getFormMeta(user);
  }
}
