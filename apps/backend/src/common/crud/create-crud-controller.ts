import {
  Body,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  ParseUUIDPipe,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type {
  CrudFormSchemaDto,
  CrudResourceMetaDto,
  SearchFilterConfigDto,
} from '@repo/utils';
import type { CrudEntity } from './base.entity';
import type { AuthenticatedUser, CrudConfig, CrudId } from './crud.types';
import type { CrudEscritaPort } from './application/ports/crud-escrita.port';
import type { CrudLeituraPort } from './application/ports/crud-leitura.port';
import { CurrentUser } from './decorators/current-user.decorator';
import { DtoValidationPipe } from './pipes/dto-validation.pipe';
import { Operation } from '../../auth/permissions/operation.decorator';
import { ValidationException } from '../exceptions/validation.exception';

export interface ICrudController<
  E extends CrudEntity,
  C extends object,
  U extends { version: number },
> {
  create(dto: C, user: AuthenticatedUser | null): Promise<E>;
  findAll(
    query: Record<string, unknown>,
    user: AuthenticatedUser | null,
  ): Promise<unknown>;
  getMeta(user: AuthenticatedUser | null): Promise<CrudResourceMetaDto>;
  getFilterMeta(user: AuthenticatedUser | null): Promise<SearchFilterConfigDto>;
  getFormMeta(user: AuthenticatedUser | null): Promise<{
    createForm: CrudFormSchemaDto;
    updateForm: CrudFormSchemaDto;
  }>;
  findOne(id: CrudId, user: AuthenticatedUser | null): Promise<E>;
  update(id: CrudId, dto: U, user: AuthenticatedUser | null): Promise<E>;
  remove(
    id: CrudId,
    rawVersion: unknown,
    user: AuthenticatedUser | null,
  ): Promise<void>;
}

export function createCrudController<
  E extends CrudEntity,
  C extends object,
  U extends { version: number },
>(
  config: CrudConfig<E, C, U>,
): new (
  escrita: CrudEscritaPort<E, C, U>,
  leitura: CrudLeituraPort<E>,
) => ICrudController<E, C, U> {
  const resource = config.resource;

  const idPipe =
    config.idType === 'integer'
      ? new ParseIntPipe({
          exceptionFactory: () =>
            new ValidationException(
              [
                {
                  field: 'id',
                  message: 'O id deve ser um número inteiro válido',
                },
              ],
              'Dados inválidos',
            ),
        })
      : new ParseUUIDPipe({
          exceptionFactory: () =>
            new ValidationException(
              [{ field: 'id', message: 'O id deve ser um UUID válido' }],
              'Dados inválidos',
            ),
        });

  @ApiBearerAuth('JWT-auth')
  @ApiTags(resource)
  class CrudControllerBase implements ICrudController<E, C, U> {
    constructor(
      protected readonly escrita: CrudEscritaPort<E, C, U>,
      protected readonly leitura: CrudLeituraPort<E>,
    ) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    @Operation(`${resource}:create`)
    @ApiOperation({
      summary: `Criar ${resource}`,
      description: `Cria um novo registro em "${resource}". Exige a role "${resource}:create".`,
    })
    @ApiBody({ type: config.createDto })
    @ApiResponse({
      status: HttpStatus.CREATED,
      description: 'Registro criado com sucesso.',
      type: config.entity,
    })
    @ApiResponse({
      status: HttpStatus.BAD_REQUEST,
      description: 'Dados inválidos ou campos obrigatórios ausentes.',
    })
    @ApiResponse({
      status: HttpStatus.UNAUTHORIZED,
      description: 'Token JWT ausente ou inválido.',
    })
    @ApiResponse({
      status: HttpStatus.FORBIDDEN,
      description: `Acesso negado (usuário sem permissão "${resource}:create").`,
    })
    @ApiResponse({
      status: HttpStatus.CONFLICT,
      description: 'Conflito de unicidade ou regra de negócio.',
    })
    public async create(
      @Body(new DtoValidationPipe(config.createDto)) dto: C,
      @CurrentUser() user: AuthenticatedUser | null,
    ): Promise<E> {
      return this.escrita.create(dto, user);
    }

    @Get()
    @HttpCode(HttpStatus.OK)
    @Operation(`${resource}:read`)
    @ApiOperation({
      summary: `Listar ${resource}`,
      description: `Retorna lista paginada de "${resource}". Exige a role "${resource}:read".`,
    })
    @ApiQuery({
      name: 'page',
      required: false,
      type: Number,
      example: 1,
      description: 'Número da página (padrão: 1)',
    })
    @ApiQuery({
      name: 'limit',
      required: false,
      type: Number,
      example: 10,
      description: 'Quantidade de itens por página (padrão: 10, máx: 5000)',
    })
    @ApiQuery({
      name: 'sort',
      required: false,
      type: String,
      example: 'createdAt:DESC',
      description: 'Campo para ordenação',
    })
    @ApiQuery({
      name: 'search',
      required: false,
      type: String,
      description: 'Termo de busca textual nos campos pesquisáveis',
    })
    @ApiResponse({
      status: HttpStatus.OK,
      description: 'Lista paginada obtida com sucesso.',
    })
    @ApiResponse({
      status: HttpStatus.BAD_REQUEST,
      description: 'Parâmetros de paginação, ordenação ou filtro inválidos.',
    })
    @ApiResponse({
      status: HttpStatus.UNAUTHORIZED,
      description: 'Token JWT ausente ou inválido.',
    })
    @ApiResponse({
      status: HttpStatus.FORBIDDEN,
      description: `Acesso negado (usuário sem permissão "${resource}:read").`,
    })
    public async findAll(
      @Query() query: Record<string, unknown>,
      @CurrentUser() user: AuthenticatedUser | null,
    ) {
      return this.leitura.findAll(query, user);
    }

    @Get('meta')
    @HttpCode(HttpStatus.OK)
    @Operation(`${resource}:read`)
    @ApiOperation({
      summary: `Metadados completos de ${resource}`,
      description: `Retorna metadados de busca (SmartFilterBar) e schemas de formulário (create/update) extraídos por reflexão. Exige a role "${resource}:read".`,
    })
    @ApiResponse({
      status: HttpStatus.OK,
      description: 'Metadados do recurso retornados com sucesso.',
    })
    public async getMeta(
      @CurrentUser() user: AuthenticatedUser | null,
    ): Promise<CrudResourceMetaDto> {
      return this.leitura.getMeta(user);
    }

    @Get('meta/filters')
    @HttpCode(HttpStatus.OK)
    @Operation(`${resource}:read`)
    @ApiOperation({
      summary: `Metadados de filtro de ${resource}`,
      description: `Retorna a configuração de campos de busca para o SmartFilterBar. Exige a role "${resource}:read".`,
    })
    @ApiResponse({
      status: HttpStatus.OK,
      description: 'Metadados de busca retornados com sucesso.',
    })
    public async getFilterMeta(
      @CurrentUser() user: AuthenticatedUser | null,
    ): Promise<SearchFilterConfigDto> {
      return this.leitura.getFilterMeta(user);
    }

    @Get('meta/form')
    @HttpCode(HttpStatus.OK)
    @Operation(`${resource}:read`)
    @ApiOperation({
      summary: `Metadados de formulário de ${resource}`,
      description: `Retorna os schemas de formulário de criação e atualização. Exige a role "${resource}:read".`,
    })
    @ApiResponse({
      status: HttpStatus.OK,
      description: 'Metadados de formulário retornados com sucesso.',
    })
    public async getFormMeta(
      @CurrentUser() user: AuthenticatedUser | null,
    ): Promise<{
      createForm: CrudFormSchemaDto;
      updateForm: CrudFormSchemaDto;
    }> {
      return this.leitura.getFormMeta(user);
    }

    @Get(':id')
    @HttpCode(HttpStatus.OK)
    @Operation(`${resource}:read`)
    @ApiOperation({
      summary: `Buscar ${resource} por ID`,
      description: `Retorna os dados do registro correspondente ao ID informado. Exige a role "${resource}:read".`,
    })
    @ApiParam({
      name: 'id',
      type: config.idType === 'integer' ? Number : String,
      format: config.idType === 'integer' ? undefined : 'uuid',
      description:
        config.idType === 'integer'
          ? 'ID numérico do registro'
          : 'UUID do registro',
    })
    @ApiResponse({
      status: HttpStatus.OK,
      description: 'Registro retornado com sucesso.',
      type: config.entity,
    })
    @ApiResponse({
      status: HttpStatus.BAD_REQUEST,
      description:
        config.idType === 'integer'
          ? 'ID numérico inválido.'
          : 'UUID inválido.',
    })
    @ApiResponse({
      status: HttpStatus.UNAUTHORIZED,
      description: 'Token JWT ausente ou inválido.',
    })
    @ApiResponse({
      status: HttpStatus.FORBIDDEN,
      description: `Acesso negado (usuário sem permissão "${resource}:read").`,
    })
    @ApiResponse({
      status: HttpStatus.NOT_FOUND,
      description: 'Registro não encontrado ou excluído.',
    })
    public async findOne(
      @Param('id', idPipe) id: CrudId,
      @CurrentUser() user: AuthenticatedUser | null,
    ): Promise<E> {
      return this.leitura.findOne(id, user);
    }

    @Patch(':id')
    @HttpCode(HttpStatus.OK)
    @Operation(`${resource}:update`)
    @ApiOperation({
      summary: `Atualizar ${resource}`,
      description: `Atualiza parcialmente o registro. Exige version para concorrência otimista e role "${resource}:update".`,
    })
    @ApiParam({
      name: 'id',
      type: config.idType === 'integer' ? Number : String,
      format: config.idType === 'integer' ? undefined : 'uuid',
      description:
        config.idType === 'integer'
          ? 'ID numérico do registro'
          : 'UUID do registro',
    })
    @ApiBody({ type: config.updateDto })
    @ApiResponse({
      status: HttpStatus.OK,
      description: 'Registro atualizado com sucesso.',
      type: config.entity,
    })
    @ApiResponse({
      status: HttpStatus.BAD_REQUEST,
      description: 'Dados inválidos ou versão ausente/inválida.',
    })
    @ApiResponse({
      status: HttpStatus.UNAUTHORIZED,
      description: 'Token JWT ausente ou inválido.',
    })
    @ApiResponse({
      status: HttpStatus.FORBIDDEN,
      description: `Acesso negado (usuário sem permissão "${resource}:update").`,
    })
    @ApiResponse({
      status: HttpStatus.NOT_FOUND,
      description: 'Registro não encontrado ou já excluído.',
    })
    @ApiResponse({
      status: HttpStatus.CONFLICT,
      description: 'Conflito de versão ou regra de negócio.',
    })
    public async update(
      @Param('id', idPipe) id: CrudId,
      @Body(new DtoValidationPipe(config.updateDto)) dto: U,
      @CurrentUser() user: AuthenticatedUser | null,
    ): Promise<E> {
      return this.escrita.update(id, dto, user);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @Operation(`${resource}:delete`)
    @ApiOperation({
      summary: `Remover ${resource}`,
      description: `Remove o registro (lógica ou fisicamente). Exige version e role "${resource}:delete".`,
    })
    @ApiParam({
      name: 'id',
      type: config.idType === 'integer' ? Number : String,
      format: config.idType === 'integer' ? undefined : 'uuid',
      description:
        config.idType === 'integer'
          ? 'ID numérico do registro'
          : 'UUID do registro',
    })
    @ApiQuery({
      name: 'version',
      required: true,
      type: Number,
      example: 1,
      description: 'Versão atual do registro para locking otimista',
    })
    @ApiResponse({
      status: HttpStatus.NO_CONTENT,
      description: 'Registro removido com sucesso.',
    })
    @ApiResponse({
      status: HttpStatus.BAD_REQUEST,
      description: 'Parâmetro version ausente ou inválido.',
    })
    @ApiResponse({
      status: HttpStatus.UNAUTHORIZED,
      description: 'Token JWT ausente ou inválido.',
    })
    @ApiResponse({
      status: HttpStatus.FORBIDDEN,
      description: `Acesso negado (usuário sem permissão "${resource}:delete").`,
    })
    @ApiResponse({
      status: HttpStatus.NOT_FOUND,
      description: 'Registro não encontrado ou já excluído.',
    })
    @ApiResponse({
      status: HttpStatus.CONFLICT,
      description: 'Conflito de versão ou registro em uso.',
    })
    public async remove(
      @Param('id', idPipe) id: CrudId,
      @Query('version') rawVersion: unknown,
      @CurrentUser() user: AuthenticatedUser | null,
    ): Promise<void> {
      if (
        rawVersion === undefined ||
        rawVersion === null ||
        rawVersion === ''
      ) {
        throw new ValidationException(
          [
            {
              field: 'version',
              message: 'O parâmetro "version" é obrigatório',
            },
          ],
          'Dados inválidos',
        );
      }

      const version = Number(rawVersion);
      if (!Number.isInteger(version) || version < 1) {
        throw new ValidationException(
          [
            {
              field: 'version',
              message: 'A versão deve ser um número inteiro maior ou igual a 1',
            },
          ],
          'Dados inválidos',
        );
      }

      await this.escrita.remove(id, version, user);
    }
  }

  Object.defineProperty(CrudControllerBase, 'name', {
    value: `${resource.charAt(0).toUpperCase() + resource.slice(1)}CrudControllerBase`,
  });

  return CrudControllerBase;
}
