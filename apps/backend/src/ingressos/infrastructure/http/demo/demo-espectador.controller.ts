import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  DependenteResumoDto,
  EspectadorResumoDto,
} from '@repo/utils';
import { Operation } from '../../../../auth/permissions/operation.decorator';
import type {
  DependenteResumo,
  EspectadorResumo,
} from '../../../application/ports/espectador.port';
import { ingressoDemoHabilitado } from '../../demo/ingresso-demo.config';
import { DemoEspectadorStore } from '../../adapters/demo-espectador.store';
import { CriarDependenteDemoDto } from './dto/criar-dependente-demo.dto';
import { CriarEspectadorDemoDto } from './dto/criar-espectador-demo.dto';

@ApiBearerAuth('JWT-auth')
@ApiTags('ingressos')
@Controller('ingressos/demo/espectadores')
export class DemoEspectadorController {
  constructor(private readonly store: DemoEspectadorStore) {}

  @Get()
  @Operation('ingressos:emitir')
  @ApiOperation({ summary: 'Busca espectadores demo por CPF ou nome' })
  buscar(@Query('termo') termo = ''): EspectadorResumoDto[] {
    this.garantirDemoHabilitada();
    return this.store
      .buscarPorCpfOuNome(String(termo))
      .map((espectador) => this.paraDto(espectador));
  }

  @Get(':id')
  @Operation('ingressos:emitir')
  @ApiOperation({ summary: 'Detalha um espectador demo' })
  detalhar(@Param('id', ParseIntPipe) id: number): EspectadorResumoDto {
    this.garantirDemoHabilitada();
    const espectador = this.store.buscarPorId(id);
    if (!espectador) {
      throw new NotFoundException('Espectador demo não encontrado');
    }
    return this.paraDto(espectador);
  }

  @Post()
  @Operation('ingressos:emitir')
  @ApiOperation({ summary: 'Cadastra um espectador demo' })
  criar(@Body() dto: CriarEspectadorDemoDto): EspectadorResumoDto {
    this.garantirDemoHabilitada();
    return this.paraDto(
      this.store.criarRapido({
        nome: dto.nome,
        cpf: dto.cpf,
        dataNascimento: new Date(dto.dataNascimento),
        telefone: dto.telefone,
        email: dto.email ?? null,
        cep: dto.cep,
        endereco: dto.endereco,
        bairro: dto.bairro,
        sexo: dto.sexo ?? null,
        necessidade: dto.necessidade ?? null,
      }),
    );
  }

  @Post(':id/dependentes')
  @Operation('ingressos:emitir')
  @ApiOperation({ summary: 'Adiciona um dependente demo ao espectador' })
  adicionarDependente(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CriarDependenteDemoDto,
  ): DependenteResumoDto {
    this.garantirDemoHabilitada();
    return this.paraDependenteDto(
      this.store.adicionarDependente(id, {
        nome: dto.nome,
        dataNascimento: new Date(dto.dataNascimento),
        grauParentesco: dto.grauParentesco,
        necessidade: dto.necessidade ?? null,
      }),
    );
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

  private garantirDemoHabilitada(): void {
    if (!ingressoDemoHabilitado()) {
      throw new NotFoundException('Modo demo desabilitado');
    }
  }
}
