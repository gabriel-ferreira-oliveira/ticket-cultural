import {
  Controller,
  Get,
  HttpStatus,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { MapaDoEventoDto } from '@repo/utils';
import { Operation } from '../../../../auth/permissions/operation.decorator';
import { BusinessException } from '../../../../common/exceptions/business.exception';
import { ConsultarEventoAtivoUseCase } from '../../../../evento/application/use-cases/consultar-evento-ativo.use-case';
import { ConsultarMapa } from '../../../application/use-cases/consultar-mapa.use-case';

@ApiBearerAuth('JWT-auth')
@ApiTags('assentos')
@Controller('evento-ativo')
export class EventoAtivoMapaController {
  constructor(
    private readonly consultarEventoAtivo: ConsultarEventoAtivoUseCase,
    private readonly consultarMapa: ConsultarMapa,
  ) {}

  @Get('mapa')
  @Operation('eventos:ver-ativo')
  @ApiOperation({
    summary: 'Consultar mapa somente para o evento ativo',
  })
  @ApiQuery({ name: 'eventoId', required: true, format: 'uuid' })
  async mapa(
    @Query('eventoId', ParseUUIDPipe) eventoId: string,
  ): Promise<MapaDoEventoDto> {
    const resultado = await this.consultarEventoAtivo.executar();
    const eventoAtivoId = resultado.eventoAtivo?.evento.id;

    if (!eventoAtivoId) {
      throw new BusinessException(
        'Não há evento ativo para consultar o mapa.',
        'EVENTO_NAO_ATIVO',
        HttpStatus.CONFLICT,
      );
    }

    if (eventoAtivoId !== eventoId) {
      throw new BusinessException(
        'O mapa só pode ser consultado para o evento ativo.',
        'EVENTO_NAO_ATIVO',
        HttpStatus.CONFLICT,
      );
    }

    return this.consultarMapa.montarMapa(eventoAtivoId);
  }
}
