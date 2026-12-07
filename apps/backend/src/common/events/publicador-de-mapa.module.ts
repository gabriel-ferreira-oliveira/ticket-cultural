import { Global, Module } from '@nestjs/common';
import { PublicadorDeMapa } from './publicador-de-mapa.service';

@Global()
@Module({
  providers: [PublicadorDeMapa],
  exports: [PublicadorDeMapa],
})
export class PublicadorDeMapaModule {}
