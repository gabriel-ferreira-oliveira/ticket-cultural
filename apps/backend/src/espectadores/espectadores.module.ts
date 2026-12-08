import { Module } from '@nestjs/common';
import { CepModule } from '../common/cep/cep.module';
import { EspectadoresController } from './espectadores.controller';
import { EspectadoresService } from './espectadores.service';
import {
  DependentesController,
  TiposDeficienciaController,
} from './dependentes.controller';
import { DependentesService } from './dependentes.service';

@Module({
  imports: [CepModule],
  controllers: [
    EspectadoresController,
    DependentesController,
    TiposDeficienciaController,
  ],
  providers: [EspectadoresService, DependentesService],
  exports: [EspectadoresService, DependentesService],
})
export class EspectadoresModule {}
