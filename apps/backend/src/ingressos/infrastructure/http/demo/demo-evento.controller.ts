import {
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { EventoResumoDto } from '@repo/utils';
import { Operation } from '../../../../auth/permissions/operation.decorator';
import { EVENTO_PORT } from '../../../application/ports/evento.port';
import type {
  EventoPort,
  EventoResumo,
} from '../../../application/ports/evento.port';
import { estaNaJanelaEmissao } from '../../../application/services/regras-janela';
import { ingressoDemoHabilitado } from '../../demo/ingresso-demo.config';

@ApiBearerAuth('JWT-auth')
@ApiTags('ingressos')
@Controller('ingressos/demo/eventos')
export class DemoEventoController {
  constructor(
    @Inject(EVENTO_PORT)
    private readonly eventos: EventoPort,
  ) {}

  @Get()
  @Operation('ingressos:emitir')
  @ApiOperation({ summary: 'Lista os eventos demo da emissão' })
  async listar(): Promise<EventoResumoDto[]> {
    this.garantirDemoHabilitada();
    const agora = new Date();
    const eventos = await this.eventos.listarDisponiveis(agora);
    return eventos.map((evento) => this.paraDto(evento, agora));
  }

  @Get(':id')
  @Operation('ingressos:emitir')
  @ApiOperation({ summary: 'Detalha um evento demo da emissão' })
  async detalhar(@Param('id') id: string): Promise<EventoResumoDto> {
    this.garantirDemoHabilitada();
    const agora = new Date();
    const evento = await this.eventos.buscar(id);
    if (!evento) {
      throw new NotFoundException('Evento demo não encontrado');
    }
    return this.paraDto(evento, agora);
  }

  private paraDto(
    evento: EventoResumo,
    agora: Date,
  ): EventoResumoDto {
    return {
      id: evento.id,
      titulo: evento.titulo,
      inicio: evento.inicio.toISOString(),
      fim: evento.fim.toISOString(),
      antecedenciaEmissaoHoras: evento.antecedenciaEmissaoHoras,
      toleranciaEmissaoMinutos: evento.toleranciaEmissaoMinutos,
      status: evento.status,
      janelaEmissaoAberta: estaNaJanelaEmissao(evento, agora),
    };
  }

  private garantirDemoHabilitada(): void {
    if (!ingressoDemoHabilitado()) {
      throw new NotFoundException('Modo demo desabilitado');
    }
  }
}
