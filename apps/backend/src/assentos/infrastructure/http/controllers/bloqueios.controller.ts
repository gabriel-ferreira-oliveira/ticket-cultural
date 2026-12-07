import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Optional,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ASSENTO_ROLES, BloqueioDto, PageResult } from '@repo/utils';
import { CurrentUser } from '../../../../common/crud/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../../../common/crud/crud.types';
import { BusinessException } from '../../../../common/exceptions/business.exception';
import { PublicadorDeMapa } from '../../../../common/events/publicador-de-mapa.service';
import { Operation } from '../../../../auth/permissions/operation.decorator';
import { BloquearAssentos } from '../../../application/use-cases/bloquear-assentos.use-case';
import { DesbloquearAssentos } from '../../../application/use-cases/desbloquear-assentos.use-case';
import { DetalharBloqueio } from '../../../application/use-cases/detalhar-bloqueio.use-case';
import { EditarBloqueio } from '../../../application/use-cases/editar-bloqueio.use-case';
import { ListarBloqueios } from '../../../application/use-cases/listar-bloqueios.use-case';
import {
  CreateBlockBodyDto,
  UnblockSeatsBodyDto,
  UpdateBlockBodyDto,
} from '../../../dto/bloqueio.dto';
import { FilterBloqueiosQueryDto } from '../../../dto/filter-bloqueios.dto';
import { mapearErroAssento } from '../mappers/assento-error.mapper';
import { toBloqueioDto } from '../mappers/bloqueio.mapper';

@ApiBearerAuth('JWT-auth')
@ApiTags('bloqueios')
@Controller('bloqueios')
export class BloqueiosController {
  constructor(
    private readonly bloquearAssentos: BloquearAssentos,
    private readonly detalharBloqueio: DetalharBloqueio,
    private readonly editarBloqueio: EditarBloqueio,
    private readonly desbloquearAssentos: DesbloquearAssentos,
    private readonly listarBloqueios: ListarBloqueios,
    @Optional()
    private readonly publicadorDeMapa?: PublicadorDeMapa,
  ) {}

  @Post()
  @Operation(ASSENTO_ROLES.blockCreate)
  @ApiOperation({ summary: 'Bloquear assentos' })
  @ApiResponse({ status: HttpStatus.CREATED, type: Object })
  async criar(
    @Body() dto: CreateBlockBodyDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<BloqueioDto[]> {
    return this.executarComMapa(async () =>
      (await this.bloquearAssentos.executar(dto, this.atorId(user))).map(
        toBloqueioDto,
      ),
    );
  }

  @Get()
  @Operation(ASSENTO_ROLES.blockRead)
  @ApiOperation({ summary: 'Listar bloqueios' })
  async listar(
    @Query() filtro: FilterBloqueiosQueryDto,
  ): Promise<PageResult<BloqueioDto>> {
    return this.executar(async () => {
      const resultado = await this.listarBloqueios.executar(filtro);
      return {
        items: resultado.items.map(toBloqueioDto),
        total: resultado.total,
        page: resultado.page,
        limit: resultado.limit,
      };
    });
  }

  @Get(':id')
  @Operation(ASSENTO_ROLES.blockRead)
  @ApiOperation({ summary: 'Detalhar bloqueio' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async detalhar(@Param('id', ParseUUIDPipe) id: string): Promise<BloqueioDto> {
    return this.executar(async () =>
      toBloqueioDto(await this.detalharBloqueio.executar(id)),
    );
  }

  @Patch(':id')
  @Operation(ASSENTO_ROLES.blockUpdate)
  @ApiOperation({ summary: 'Editar bloqueio' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async editar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBlockBodyDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<BloqueioDto> {
    return this.executarComMapa(async () =>
      toBloqueioDto(
        await this.editarBloqueio.executar(id, dto, this.atorId(user)),
      ),
    );
  }

  @Post('desbloqueio')
  @Operation(ASSENTO_ROLES.blockUnlock)
  @ApiOperation({ summary: 'Desbloquear assentos' })
  async desbloquear(
    @Body() dto: UnblockSeatsBodyDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<BloqueioDto[]> {
    return this.executarComMapa(async () =>
      (await this.desbloquearAssentos.executar(dto, this.atorId(user))).map(
        toBloqueioDto,
      ),
    );
  }

  private atorId(user: AuthenticatedUser | null): string {
    if (!user?.id) {
      throw new BusinessException(
        'Não autenticado',
        'UNAUTHORIZED',
        HttpStatus.UNAUTHORIZED,
      );
    }
    return user.id;
  }

  private async executarComMapa<T>(acao: () => Promise<T>): Promise<T> {
    const resultado = await this.executar(acao);
    this.publicadorDeMapa?.publicar();
    return resultado;
  }

  private async executar<T>(acao: () => Promise<T>): Promise<T> {
    try {
      return await acao();
    } catch (erro) {
      throw mapearErroAssento(erro);
    }
  }
}
