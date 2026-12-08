import { ApiProperty } from '@nestjs/swagger';
import { Evento } from '../entities/evento.entity';

export class EventoEmissaoAtivaDto {
  @ApiProperty({ type: Evento })
  evento!: Evento;

  @ApiProperty({ type: String, format: 'date-time' })
  encerraEm!: Date;
}

export class ProximoEventoAtivoDto {
  @ApiProperty({ type: Evento })
  evento!: Evento;

  @ApiProperty({ type: String, format: 'date-time' })
  aberturaEm!: Date;
}

export class EventoAtivoDto {
  @ApiProperty({ type: EventoEmissaoAtivaDto, nullable: true })
  eventoAtivo!: EventoEmissaoAtivaDto | null;

  @ApiProperty({ type: ProximoEventoAtivoDto, nullable: true })
  proximoEvento!: ProximoEventoAtivoDto | null;
}
