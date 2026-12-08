import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Param,
  ParseIntPipe,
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
import type {
  DependenteResumoDto,
  EspectadorResumoDto,
} from '@repo/utils';
import { Operation } from '../../../auth/permissions/operation.decorator';
import { CurrentUser } from '../../../common/crud/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../../common/crud/crud.types';
import {
  ESPECTADOR_PORT,
  type DependenteResumo,
  type EspectadorPort,
  type EspectadorResumo,
} from '../../application/ports/espectador.port';
import {
  CriarDependenteIngressoDto,
  CriarEspectadorIngressoDto,
} from '../../dto/espectador-ingresso.dto';

@ApiBearerAuth('JWT-auth')
@ApiTags('ingressos')
@Controller('ingressos/espectadores')
export class EspectadoresIngressoController {
  constructor(
    @Inject(ESPECTADOR_PORT)
    private readonly espectadores: EspectadorPort,
  ) {}

  @Get()
  @Operation('ingressos:emitir')
  @ApiOperation({ summary: 'Busca espectadores reais por CPF ou nome' })
  @ApiResponse({ status: HttpStatus.OK })
  async buscar(@Query('termo') termo = ''): Promise<EspectadorResumoDto[]> {
    const espectadores = await this.espectadores.buscarPorCpfOuNome(
      String(termo),
    );
    return espectadores.map((espectador) => this.paraDto(espectador));
  }

  @Get(':id')
  @Operation('ingressos:emitir')
  @ApiOperation({ summary: 'Detalha um espectador real' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: HttpStatus.OK })
  async detalhar(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<EspectadorResumoDto> {
    const espectador = await this.espectadores.buscarPorId(id);
    if (!espectador) {
      throw new NotFoundException('Espectador não encontrado');
    }
    return this.paraDto(espectador);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Operation('ingressos:emitir')
  @ApiOperation({ summary: 'Cadastra um espectador no cadastro rápido' })
  @ApiResponse({ status: HttpStatus.CREATED })
  async criar(
    @Body() dto: CriarEspectadorIngressoDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<EspectadorResumoDto> {
    const espectador = await this.espectadores.criarRapido(
      {
        nome: dto.nome,
        cpf: dto.cpf,
        dataNascimento: new Date(dto.dataNascimento),
        telefone: dto.telefone,
        email: dto.email,
        cep: dto.cep,
        endereco: dto.endereco ?? '',
        bairro: dto.bairro ?? '',
        sexo: dto.sexo ?? null,
        necessidade: dto.necessidade ?? null,
      },
      user,
    );
    return this.paraDto(espectador);
  }

  @Post(':id/dependentes')
  @HttpCode(HttpStatus.CREATED)
  @Operation('ingressos:emitir')
  @ApiOperation({ summary: 'Adiciona um dependente ao espectador' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: HttpStatus.CREATED })
  async adicionarDependente(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CriarDependenteIngressoDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<DependenteResumoDto> {
    const dependente = await this.espectadores.adicionarDependente(
      id,
      {
        nome: dto.nome,
        dataNascimento: new Date(dto.dataNascimento),
        grauParentesco: dto.grauParentesco,
        necessidade: dto.necessidade ?? null,
      },
      user,
    );
    return this.paraDependenteDto(dependente);
  }

  private paraDto(espectador: EspectadorResumo): EspectadorResumoDto {
    return {
      id: espectador.id,
      nome: espectador.nome,
      cpf: espectador.cpf,
      dataNascimento: espectador.dataNascimento.toISOString(),
      ativo: espectador.ativo,
      necessidade: espectador.necessidade,
      dependentes: espectador.dependentes.map((dependente) =>
        this.paraDependenteDto(dependente),
      ),
    };
  }

  private paraDependenteDto(
    dependente: DependenteResumo,
  ): DependenteResumoDto {
    return {
      id: dependente.id,
      nome: dependente.nome,
      dataNascimento: dependente.dataNascimento.toISOString(),
      grauParentesco: dependente.grauParentesco,
      necessidade: dependente.necessidade,
    };
  }
}
