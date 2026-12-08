import {
  Body,
  Controller,
  Get,
  HttpStatus,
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
import {
  ASSENTO_ROLES,
  AssentoDetalheDto,
  AssentoDto,
  LayoutAssentoDto,
  PageResult,
  PreviaSequenciaResposta,
} from '@repo/utils';
import { CurrentUser } from '../../../../common/crud/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../../../common/crud/crud.types';
import { Operation } from '../../../../auth/permissions/operation.decorator';
import { AlterarAssento } from '../../../application/use-cases/alterar-assento.use-case';
import { CadastrarAssento } from '../../../application/use-cases/cadastrar-assento.use-case';
import { CadastrarAssentosEmSequencia } from '../../../application/use-cases/cadastrar-assentos-em-sequencia.use-case';
import { DetalharAssento } from '../../../application/use-cases/detalhar-assento.use-case';
import { ListarAssentos } from '../../../application/use-cases/listar-assentos.use-case';
import { PrevisualizarSequencia } from '../../../application/use-cases/previsualizar-sequencia.use-case';
import { LayoutTeatroService } from '../../layout/layout-teatro.service';
import {
  CreateAssentoBodyDto,
  PreviewSequenceBodyDto,
} from '../../../dto/assento.dto';
import { FilterAssentosQueryDto } from '../../../dto/filter-assentos.dto';
import { UpdateAssentoBodyDto } from '../../../dto/update-assento.dto';
import { mapearErroAssento } from '../mappers/assento-error.mapper';
import {
  toAssentoDetalheDto,
  toAssentoDto,
  toAssentoPage,
} from '../mappers/assento.mapper';

@ApiBearerAuth('JWT-auth')
@ApiTags('assentos')
@Controller('assentos')
export class AssentosController {
  constructor(
    private readonly cadastrarAssento: CadastrarAssento,
    private readonly previsualizarSequencia: PrevisualizarSequencia,
    private readonly cadastrarAssentosEmSequencia: CadastrarAssentosEmSequencia,
    private readonly listarAssentos: ListarAssentos,
    private readonly detalharAssento: DetalharAssento,
    private readonly alterarAssento: AlterarAssento,
    private readonly layoutTeatro: LayoutTeatroService,
  ) {}

  @Post()
  @Operation(ASSENTO_ROLES.create)
  @ApiOperation({ summary: 'Cadastrar assento' })
  @ApiResponse({ status: HttpStatus.CREATED, type: Object })
  async criar(
    @Body() dto: CreateAssentoBodyDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<AssentoDto> {
    return this.executar(async () =>
      toAssentoDto(await this.cadastrarAssento.executar(dto, user?.id ?? null)),
    );
  }

  @Post('lotes/previa')
  @Operation(ASSENTO_ROLES.create)
  @ApiOperation({ summary: 'Pré-visualizar cadastro em sequência' })
  async previa(
    @Body() dto: PreviewSequenceBodyDto,
  ): Promise<PreviaSequenciaResposta> {
    return this.executar(() => this.previsualizarSequencia.executar(dto));
  }

  @Post('lotes')
  @Operation(ASSENTO_ROLES.create)
  @ApiOperation({ summary: 'Cadastrar assentos em sequência' })
  async criarLote(
    @Body() dto: PreviewSequenceBodyDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<AssentoDto[]> {
    return this.executar(async () => {
      const criados = await this.cadastrarAssentosEmSequencia.executar(
        dto,
        user?.id ?? null,
      );
      return criados.map(toAssentoDto);
    });
  }

  @Get()
  @Operation(ASSENTO_ROLES.read)
  @ApiOperation({ summary: 'Listar assentos' })
  async listar(
    @Query() filtro: FilterAssentosQueryDto,
  ): Promise<PageResult<AssentoDto>> {
    return this.executar(async () =>
      toAssentoPage(await this.listarAssentos.executar(filtro)),
    );
  }

  @Get('layout')
  @Operation(ASSENTO_ROLES.mapRead)
  @ApiOperation({ summary: 'Consultar o layout fixo do teatro' })
  layout(): LayoutAssentoDto[] {
    return this.layoutTeatro.listarAssentos();
  }

  @Get(':id')
  @Operation(ASSENTO_ROLES.read)
  @ApiOperation({ summary: 'Detalhar assento' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async detalhar(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AssentoDetalheDto> {
    return this.executar(async () =>
      toAssentoDetalheDto(await this.detalharAssento.executar(id)),
    );
  }

  @Patch(':id')
  @Operation(ASSENTO_ROLES.update)
  @ApiOperation({ summary: 'Alterar assento' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async alterar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAssentoBodyDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<AssentoDto> {
    return this.executar(async () =>
      toAssentoDto(
        await this.alterarAssento.executar(id, dto, user?.id ?? null),
      ),
    );
  }

  private async executar<T>(acao: () => Promise<T>): Promise<T> {
    try {
      return await acao();
    } catch (erro) {
      throw mapearErroAssento(erro);
    }
  }
}
