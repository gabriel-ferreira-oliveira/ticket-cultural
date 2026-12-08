import { Module } from '@nestjs/common';
import { AssentosModule } from '../assentos/assentos.module';
import { EventoModule } from '../evento/evento.module';
import { PublicadorDeMapaModule } from '../common/events/publicador-de-mapa.module';
import { CenarioTvDemoAdapter } from './infrastructure/adapters/cenario-tv-demo.adapter';
import { EventoAtivoAdapter } from './infrastructure/adapters/evento-ativo.adapter';
import { RegistroDeDestaquesEmMemoria } from './infrastructure/adapters/registro-de-destaques-em-memoria.adapter';
import { CENARIO_TV_DEMO_PORT } from './application/ports/cenario-tv-demo.port';
import { EVENTO_ATIVO_PORT } from './application/ports/evento-ativo.port';
import { REGISTRO_DE_DESTAQUES_PORT } from './application/ports/registro-de-destaques.port';
import { LimitadorDeDestaque } from './application/limitador-de-destaque';
import { ConsultarMapaPublico } from './application/use-cases/consultar-mapa-publico.use-case';
import { DestacarAssentos } from './application/use-cases/destacar-assentos.use-case';
import { RemoverDestaque } from './application/use-cases/remover-destaque.use-case';
import { TvStreamService } from './application/tv-stream.service';
import { TvDestaqueController } from './infrastructure/http/controllers/tv-destaque.controller';
import { TvPublicoController } from './infrastructure/http/controllers/tv-publico.controller';

@Module({
  imports: [AssentosModule, EventoModule, PublicadorDeMapaModule],
  controllers: [TvPublicoController, TvDestaqueController],
  providers: [
    EventoAtivoAdapter,
    {
      provide: EVENTO_ATIVO_PORT,
      useExisting: EventoAtivoAdapter,
    },
    CenarioTvDemoAdapter,
    {
      provide: CENARIO_TV_DEMO_PORT,
      useExisting: CenarioTvDemoAdapter,
    },
    RegistroDeDestaquesEmMemoria,
    {
      provide: REGISTRO_DE_DESTAQUES_PORT,
      useExisting: RegistroDeDestaquesEmMemoria,
    },
    LimitadorDeDestaque,
    ConsultarMapaPublico,
    DestacarAssentos,
    RemoverDestaque,
    TvStreamService,
  ],
})
export class TvModule {}
