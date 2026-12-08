import {
  Controller,
  Get,
  Inject,
  Logger,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Operation } from '../auth/permissions/operation.decorator';
import {
  LOG_SISTEMA_PORT,
  type LogSistemaPort,
} from '../auditoria/application/ports/log-sistema.port';
import { ConsultarEventoAtivoUseCase } from './application/use-cases/consultar-evento-ativo.use-case';
import { EventoAtivoDto } from './dto/evento-ativo.dto';

@ApiBearerAuth('JWT-auth')
@ApiTags('eventos')
@Controller('evento-ativo')
export class EventoAtivoController {
  private readonly logger = new Logger(EventoAtivoController.name);

  constructor(
    private readonly consultarEventoAtivo: ConsultarEventoAtivoUseCase,
    @Inject(LOG_SISTEMA_PORT)
    private readonly logSistema: LogSistemaPort,
  ) {}

  @Get()
  @Operation('eventos:ver-ativo')
  @ApiOperation({
    summary: 'Consultar evento ativo para operação de bilheteria',
  })
  @ApiOkResponse({ type: EventoAtivoDto })
  async consultar(): Promise<EventoAtivoDto> {
    try {
      return await this.consultarEventoAtivo.executar();
    } catch (erro: unknown) {
      try {
        await this.logSistema.registrarFalha({
          evento: 'FALHA_AO_CONSULTAR_EVENTO_ATIVO',
          tipoErro: erro instanceof Error ? erro.name : 'ErroDesconhecido',
        });
      } catch (falhaAoRegistrar: unknown) {
        this.logger.error(
          'Falha ao registrar erro da consulta do evento ativo',
          falhaAoRegistrar instanceof Error
            ? falhaAoRegistrar.stack
            : undefined,
        );
      }
      throw erro;
    }
  }
}
