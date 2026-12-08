import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ASSENTO_ROLES, MapaDoEventoDto } from '@repo/utils';
import { Operation } from '../../../../auth/permissions/operation.decorator';
import { ConsultarMapa } from '../../../application/use-cases/consultar-mapa.use-case';
import { mapearErroAssento } from '../mappers/assento-error.mapper';

@ApiBearerAuth('JWT-auth')
@ApiTags('assentos')
@Controller('eventos')
export class MapaController {
  constructor(private readonly consultarMapa: ConsultarMapa) {}

  @Get(':eventoId/mapa')
  @Operation(ASSENTO_ROLES.read)
  @ApiOperation({ summary: 'Consultar mapa operacional do evento' })
  @ApiParam({ name: 'eventoId', format: 'uuid' })
  async mapa(
    @Param('eventoId', ParseUUIDPipe) eventoId: string,
  ): Promise<MapaDoEventoDto> {
    try {
      return await this.consultarMapa.executar(eventoId);
    } catch (erro) {
      throw mapearErroAssento(erro);
    }
  }
}
