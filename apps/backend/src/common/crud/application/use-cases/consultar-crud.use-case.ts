import { HttpStatus } from '@nestjs/common';
import {
  CrudFormSchemaDto,
  CrudResourceMetaDto,
  PageResult,
  SearchFilterConfigDto,
} from '@repo/utils';
import { BusinessException } from '../../../exceptions/business.exception';
import { CrudEntity } from '../../base.entity';
import { parseCrudQuery } from '../../crud-query';
import { AuthenticatedUser, CrudId } from '../../crud.types';
import { getEntityStatusMeta } from '../../decorators/entity-status.decorator';
import { getMaskedFields } from '../../masking/masked.decorator';
import { DtoMetadataExplorer } from '../../metadata/dto-metadata.explorer';
import { buildSearchFilterConfig } from '../../metadata/smart-filter-metadata.service';
import { CrudLeituraPort } from '../ports/crud-leitura.port';
import { CrudLeituraConfig } from '../ports/crud-leitura-config';
import { CrudListaLeituraPort } from '../ports/crud-lista-leitura.port';
import { CrudPermissoesPort } from '../ports/crud-permissoes.port';
import { CrudRegistroLeituraPort } from '../ports/crud-registro-leitura.port';
import { MascaraCrudPort } from '../ports/mascara-crud.port';

export class ConsultarCrud<E extends CrudEntity> implements CrudLeituraPort<E> {
  private readonly dtoExplorer = new DtoMetadataExplorer();

  constructor(
    private readonly registro: CrudRegistroLeituraPort<E>,
    private readonly lista: CrudListaLeituraPort<E>,
    private readonly permissoes: CrudPermissoesPort,
    private readonly mascara: MascaraCrudPort<E>,
    private readonly config: CrudLeituraConfig<E>,
  ) {}

  async findAll(
    rawQuery: Record<string, unknown>,
    user: AuthenticatedUser | null,
  ): Promise<PageResult<E>> {
    const roles = await this.obterRoles(user);
    const maskedFields = getMaskedFields(this.config.entity);
    const parsed = parseCrudQuery(rawQuery, this.config, roles, maskedFields);
    const { items, total } = await this.lista.listar(parsed);

    return {
      items: this.mascara.applyMany(items, roles),
      total,
      page: parsed.page,
      limit: parsed.limit,
    };
  }

  async findOne(id: CrudId, user: AuthenticatedUser | null): Promise<E> {
    const roles = await this.obterRoles(user);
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

  async getMeta(user: AuthenticatedUser | null): Promise<CrudResourceMetaDto> {
    const roles = await this.obterRoles(user);
    const filters = this.obterFiltros(roles);
    const createForm = this.dtoExplorer.exploreFormSchema(
      this.config.createDto,
      'create',
      this.config.entity,
      roles,
    );
    const updateForm = this.dtoExplorer.exploreFormSchema(
      this.config.updateDto,
      'update',
      this.config.entity,
      roles,
    );
    const statusField = getEntityStatusMeta(this.config.entity);

    return {
      resource: this.config.resource,
      filters,
      createForm,
      updateForm,
      ...(statusField ? { statusField } : {}),
    };
  }

  async getFilterMeta(
    user: AuthenticatedUser | null,
  ): Promise<SearchFilterConfigDto> {
    const roles = await this.obterRoles(user);
    return this.obterFiltros(roles);
  }

  async getFormMeta(user: AuthenticatedUser | null): Promise<{
    createForm: CrudFormSchemaDto;
    updateForm: CrudFormSchemaDto;
  }> {
    const roles = await this.obterRoles(user);
    return {
      createForm: this.dtoExplorer.exploreFormSchema(
        this.config.createDto,
        'create',
        this.config.entity,
        roles,
      ),
      updateForm: this.dtoExplorer.exploreFormSchema(
        this.config.updateDto,
        'update',
        this.config.entity,
        roles,
      ),
    };
  }

  private async obterRoles(
    user: AuthenticatedUser | null,
  ): Promise<ReadonlySet<string>> {
    return user ? this.permissoes.obterRoles(user.id) : new Set<string>();
  }

  private obterFiltros(roles: ReadonlySet<string>): SearchFilterConfigDto {
    const maskedFields = getMaskedFields(this.config.entity);
    return buildSearchFilterConfig(this.config, roles, maskedFields);
  }
}
