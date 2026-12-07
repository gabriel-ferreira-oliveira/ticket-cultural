import { Controller, Get, Sse } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { MapaPublicoTvDto } from '@repo/utils';
import type { Observable } from 'rxjs';
import { ConsultarMapaPublico } from '../../../application/use-cases/consultar-mapa-publico.use-case';
import {
  TvStreamService,
  type TvSseMessage,
} from '../../../application/tv-stream.service';

@ApiTags('tv')
@Controller('publico/tv')
export class TvPublicoController {
  constructor(
    private readonly mapaPublico: ConsultarMapaPublico,
    private readonly tvStream: TvStreamService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Consultar o snapshot público da TV' })
  snapshot(): Promise<MapaPublicoTvDto> {
    return this.mapaPublico.executar();
  }

  @Sse('stream')
  @ApiOperation({ summary: 'Assinar o stream SSE da TV' })
  stream(): Observable<TvSseMessage> {
    return this.tvStream.conectar();
  }
}
