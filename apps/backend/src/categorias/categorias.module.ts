import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Categoria } from './entities/categoria.entity';
import { CategoriasService } from './categorias.service';
import { CategoriasController } from './categorias.controller';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { ExecutarEscritaCrud } from '../common/crud/application/use-cases/executar-escrita-crud.use-case';

@Module({
  imports: [TypeOrmModule.forFeature([Categoria])],
  controllers: [CategoriasController],
  providers: [
    CategoriasService,
    {
      provide: ExecutarEscritaCrud,
      useFactory: (service: CategoriasService) =>
        new ExecutarEscritaCrud(service),
      inject: [CategoriasService],
    },
    {
      provide: ConsultarCrud,
      useFactory: (service: CategoriasService) => new ConsultarCrud(service),
      inject: [CategoriasService],
    },
  ],
  exports: [CategoriasService],
})
export class CategoriasModule {}
