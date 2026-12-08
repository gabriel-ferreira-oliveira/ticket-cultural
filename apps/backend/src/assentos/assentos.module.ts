import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditoriaModule } from '../common/audit/auditoria.module';
import { EventoModule } from '../evento/evento.module';
import {
  AUDITORIA_PORT,
  AuditoriaPort,
} from '../common/audit/application/ports/auditoria.port';
import { TransactionModule } from '../common/transaction/transaction.module';
import {
  TRANSACAO_PORT,
  TransacaoPort,
} from '../common/transaction/transacao.port';
import {
  ASSENTO_REPOSITORIO_PORT,
  AssentoRepositorioPort,
} from './application/ports/assento-repositorio.port';
import {
  BLOQUEIO_REPOSITORIO_PORT,
  BloqueioAssentoRepositorioPort,
} from './application/ports/bloqueio-assento-repositorio.port';
import {
  EVENTO_CONSULTA_PORT,
  EventoConsultaPort,
} from './application/ports/evento-consulta.port';
import {
  INGRESSO_CONSULTA_PORT,
  IngressoConsultaPort,
} from './application/ports/ingresso-consulta.port';
import { RELOGIO_PORT, RelogioPort } from './application/ports/relogio.port';
import { AlterarAssento } from './application/use-cases/alterar-assento.use-case';
import { BloquearAssentos } from './application/use-cases/bloquear-assentos.use-case';
import { CadastrarAssento } from './application/use-cases/cadastrar-assento.use-case';
import { CadastrarAssentosEmSequencia } from './application/use-cases/cadastrar-assentos-em-sequencia.use-case';
import { ConsultarMapa } from './application/use-cases/consultar-mapa.use-case';
import { DesbloquearAssentos } from './application/use-cases/desbloquear-assentos.use-case';
import { DetalharAssento } from './application/use-cases/detalhar-assento.use-case';
import { DetalharBloqueio } from './application/use-cases/detalhar-bloqueio.use-case';
import { EditarBloqueio } from './application/use-cases/editar-bloqueio.use-case';
import { ListarAssentos } from './application/use-cases/listar-assentos.use-case';
import { ListarBloqueios } from './application/use-cases/listar-bloqueios.use-case';
import { PrevisualizarSequencia } from './application/use-cases/previsualizar-sequencia.use-case';
import { Assento } from './entities/assento.entity';
import { BloqueioAssento } from './entities/bloqueio-assento.entity';
import { AssentoEmissaoAdapter } from './infrastructure/adapters/assento-emissao.adapter';
import { DemoEventoConsultaAdapter } from './infrastructure/adapters/demo-evento-consulta.adapter';
import { SystemRelogioAdapter } from './infrastructure/adapters/system-relogio.adapter';
import { ASSENTO_EMISSAO_PORT } from './application/ports/assento-emissao.port';
import { IngressosConsultaModule } from '../ingressos/ingressos-consulta.module';
import { TypeOrmAssentoRepositorioAdapter } from './infrastructure/adapters/typeorm-assento-repositorio.adapter';
import { TypeOrmBloqueioAssentoRepositorioAdapter } from './infrastructure/adapters/typeorm-bloqueio-assento-repositorio.adapter';
import { LayoutTeatroService } from './infrastructure/layout/layout-teatro.service';
import { AssentosController } from './infrastructure/http/controllers/assentos.controller';
import { BloqueiosController } from './infrastructure/http/controllers/bloqueios.controller';
import { MapaController } from './infrastructure/http/controllers/mapa.controller';
import { EventoAtivoMapaController } from './infrastructure/http/controllers/evento-ativo-mapa.controller';
import { SeedAssentosService } from './infrastructure/seed/seed-assentos.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Assento, BloqueioAssento]),
    AuditoriaModule,
    EventoModule,
    TransactionModule,
    IngressosConsultaModule,
  ],
  controllers: [
    AssentosController,
    BloqueiosController,
    MapaController,
    EventoAtivoMapaController,
  ],
  providers: [
    SeedAssentosService,
    LayoutTeatroService,
    {
      provide: ASSENTO_REPOSITORIO_PORT,
      useClass: TypeOrmAssentoRepositorioAdapter,
    },
    {
      provide: BLOQUEIO_REPOSITORIO_PORT,
      useClass: TypeOrmBloqueioAssentoRepositorioAdapter,
    },
    {
      provide: RELOGIO_PORT,
      useClass: SystemRelogioAdapter,
    },
    /*
     * Adaptadores temporários. Serão substituídos quando os módulos de
     * Evento e Emissão forem implementados pelos outros times.
     */
    {
      provide: EVENTO_CONSULTA_PORT,
      useClass: DemoEventoConsultaAdapter,
    },
    {
      provide: ASSENTO_EMISSAO_PORT,
      useClass: AssentoEmissaoAdapter,
    },
    {
      provide: CadastrarAssento,
      useFactory: (
        assentos: AssentoRepositorioPort,
        auditoria: AuditoriaPort,
      ) => new CadastrarAssento(assentos, auditoria),
      inject: [ASSENTO_REPOSITORIO_PORT, AUDITORIA_PORT],
    },
    {
      provide: PrevisualizarSequencia,
      useFactory: (assentos: AssentoRepositorioPort) =>
        new PrevisualizarSequencia(assentos),
      inject: [ASSENTO_REPOSITORIO_PORT],
    },
    {
      provide: CadastrarAssentosEmSequencia,
      useFactory: (
        assentos: AssentoRepositorioPort,
        previsualizar: PrevisualizarSequencia,
        auditoria: AuditoriaPort,
      ) => new CadastrarAssentosEmSequencia(assentos, previsualizar, auditoria),
      inject: [
        ASSENTO_REPOSITORIO_PORT,
        PrevisualizarSequencia,
        AUDITORIA_PORT,
      ],
    },
    {
      provide: ListarAssentos,
      useFactory: (
        assentos: AssentoRepositorioPort,
        bloqueios: BloqueioAssentoRepositorioPort,
        eventos: EventoConsultaPort,
        ingressos: IngressoConsultaPort,
      ) => new ListarAssentos(assentos, bloqueios, eventos, ingressos),
      inject: [
        ASSENTO_REPOSITORIO_PORT,
        BLOQUEIO_REPOSITORIO_PORT,
        EVENTO_CONSULTA_PORT,
        INGRESSO_CONSULTA_PORT,
      ],
    },
    {
      provide: DetalharAssento,
      useFactory: (
        assentos: AssentoRepositorioPort,
        ingressos: IngressoConsultaPort,
      ) => new DetalharAssento(assentos, ingressos),
      inject: [ASSENTO_REPOSITORIO_PORT, INGRESSO_CONSULTA_PORT],
    },
    {
      provide: AlterarAssento,
      useFactory: (
        assentos: AssentoRepositorioPort,
        ingressos: IngressoConsultaPort,
        auditoria: AuditoriaPort,
      ) => new AlterarAssento(assentos, ingressos, auditoria),
      inject: [
        ASSENTO_REPOSITORIO_PORT,
        INGRESSO_CONSULTA_PORT,
        AUDITORIA_PORT,
      ],
    },
    {
      provide: BloquearAssentos,
      useFactory: (
        assentos: AssentoRepositorioPort,
        bloqueios: BloqueioAssentoRepositorioPort,
        eventos: EventoConsultaPort,
        ingressos: IngressoConsultaPort,
        relogio: RelogioPort,
        auditoria: AuditoriaPort,
        transacao: TransacaoPort,
      ) =>
        new BloquearAssentos(
          assentos,
          bloqueios,
          eventos,
          ingressos,
          relogio,
          auditoria,
          transacao,
        ),
      inject: [
        ASSENTO_REPOSITORIO_PORT,
        BLOQUEIO_REPOSITORIO_PORT,
        EVENTO_CONSULTA_PORT,
        INGRESSO_CONSULTA_PORT,
        RELOGIO_PORT,
        AUDITORIA_PORT,
        TRANSACAO_PORT,
      ],
    },
    {
      provide: DetalharBloqueio,
      useFactory: (bloqueios: BloqueioAssentoRepositorioPort) =>
        new DetalharBloqueio(bloqueios),
      inject: [BLOQUEIO_REPOSITORIO_PORT],
    },
    {
      provide: EditarBloqueio,
      useFactory: (
        bloqueios: BloqueioAssentoRepositorioPort,
        eventos: EventoConsultaPort,
        ingressos: IngressoConsultaPort,
        relogio: RelogioPort,
        auditoria: AuditoriaPort,
      ) =>
        new EditarBloqueio(bloqueios, eventos, ingressos, relogio, auditoria),
      inject: [
        BLOQUEIO_REPOSITORIO_PORT,
        EVENTO_CONSULTA_PORT,
        INGRESSO_CONSULTA_PORT,
        RELOGIO_PORT,
        AUDITORIA_PORT,
      ],
    },
    {
      provide: ListarBloqueios,
      useFactory: (bloqueios: BloqueioAssentoRepositorioPort) =>
        new ListarBloqueios(bloqueios),
      inject: [BLOQUEIO_REPOSITORIO_PORT],
    },
    {
      provide: DesbloquearAssentos,
      useFactory: (
        bloqueios: BloqueioAssentoRepositorioPort,
        eventos: EventoConsultaPort,
        relogio: RelogioPort,
        auditoria: AuditoriaPort,
      ) => new DesbloquearAssentos(bloqueios, eventos, relogio, auditoria),
      inject: [
        BLOQUEIO_REPOSITORIO_PORT,
        EVENTO_CONSULTA_PORT,
        RELOGIO_PORT,
        AUDITORIA_PORT,
      ],
    },
    {
      provide: ConsultarMapa,
      useFactory: (
        assentos: AssentoRepositorioPort,
        bloqueios: BloqueioAssentoRepositorioPort,
        eventos: EventoConsultaPort,
        ingressos: IngressoConsultaPort,
      ) => new ConsultarMapa(assentos, bloqueios, eventos, ingressos),
      inject: [
        ASSENTO_REPOSITORIO_PORT,
        BLOQUEIO_REPOSITORIO_PORT,
        EVENTO_CONSULTA_PORT,
        INGRESSO_CONSULTA_PORT,
      ],
    },
  ],
  exports: [
    CadastrarAssento,
    PrevisualizarSequencia,
    CadastrarAssentosEmSequencia,
    ListarAssentos,
    DetalharAssento,
    AlterarAssento,
    BloquearAssentos,
    DetalharBloqueio,
    EditarBloqueio,
    DesbloquearAssentos,
    ListarBloqueios,
    ConsultarMapa,
    ASSENTO_EMISSAO_PORT,
  ],
})
export class AssentosModule {}
