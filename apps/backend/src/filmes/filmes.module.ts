import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Filme } from './entities/filme.entity';
import { FilmesService } from './filmes.service';
import { FilmesController } from './filmes.controller';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { ExecutarEscritaCrud } from '../common/crud/application/use-cases/executar-escrita-crud.use-case';

@Module({
  imports: [TypeOrmModule.forFeature([Filme])],
  controllers: [FilmesController],
  providers: [
    FilmesService,
    {
      provide: ExecutarEscritaCrud,
      useFactory: (service: FilmesService) => new ExecutarEscritaCrud(service),
      inject: [FilmesService],
    },
    {
      provide: ConsultarCrud,
      useFactory: (service: FilmesService) => new ConsultarCrud(service),
      inject: [FilmesService],
    },
  ],
  exports: [FilmesService],
})
export class FilmesModule {}
