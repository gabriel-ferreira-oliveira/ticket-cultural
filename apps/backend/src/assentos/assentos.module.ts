import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditoriaModule } from '../common/audit/auditoria.module';
import {
  AUDITORIA_PORT,
  AuditoriaPort,
} from '../common/audit/application/ports/auditoria.port';
import {
  ASSENTO_REPOSITORIO_PORT,
  AssentoRepositorioPort,
} from './application/ports/assento-repositorio.port';
import { EVENTO_CONSULTA_PORT } from './application/ports/evento-consulta.port';
import {
  INGRESSO_CONSULTA_PORT,
  IngressoConsultaPort,
} from './application/ports/ingresso-consulta.port';
import { AlterarAssento } from './application/use-cases/alterar-assento.use-case';
import { CadastrarAssento } from './application/use-cases/cadastrar-assento.use-case';
import { CadastrarAssentosEmSequencia } from './application/use-cases/cadastrar-assentos-em-sequencia.use-case';
import { DetalharAssento } from './application/use-cases/detalhar-assento.use-case';
import { ListarAssentos } from './application/use-cases/listar-assentos.use-case';
import { PrevisualizarSequencia } from './application/use-cases/previsualizar-sequencia.use-case';
import { Assento } from './entities/assento.entity';
import { FakeEventoConsultaAdapter } from './infrastructure/adapters/fake-evento-consulta.adapter';
import { FakeIngressoConsultaAdapter } from './infrastructure/adapters/fake-ingresso-consulta.adapter';
import { TypeOrmAssentoRepositorioAdapter } from './infrastructure/adapters/typeorm-assento-repositorio.adapter';
import { AssentosController } from './infrastructure/http/controllers/assentos.controller';
import { SeedAssentosService } from './infrastructure/seed/seed-assentos.service';

@Module({
  imports: [TypeOrmModule.forFeature([Assento]), AuditoriaModule],
  controllers: [AssentosController],
  providers: [
    SeedAssentosService,
    {
      provide: ASSENTO_REPOSITORIO_PORT,
      useClass: TypeOrmAssentoRepositorioAdapter,
    },
    /*
     * Adaptadores temporários. Serão substituídos quando os módulos de
     * Evento e Emissão forem implementados pelos outros times.
     */
    {
      provide: EVENTO_CONSULTA_PORT,
      useClass: FakeEventoConsultaAdapter,
    },
    {
      provide: INGRESSO_CONSULTA_PORT,
      useClass: FakeIngressoConsultaAdapter,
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
      useFactory: (assentos: AssentoRepositorioPort) =>
        new ListarAssentos(assentos),
      inject: [ASSENTO_REPOSITORIO_PORT],
    },
    {
      provide: DetalharAssento,
      useFactory: (assentos: AssentoRepositorioPort) =>
        new DetalharAssento(assentos),
      inject: [ASSENTO_REPOSITORIO_PORT],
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
  ],
  exports: [
    CadastrarAssento,
    PrevisualizarSequencia,
    CadastrarAssentosEmSequencia,
    ListarAssentos,
    DetalharAssento,
    AlterarAssento,
  ],
})
export class AssentosModule {}
