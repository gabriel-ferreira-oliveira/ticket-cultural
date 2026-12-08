import { Controller, Get, Param } from '@nestjs/common';
import { Operation } from '../../auth/permissions/operation.decorator';
import { ViaCepService } from './viacep.service';

@Controller('cep')
export class CepController {
  constructor(private readonly viacep: ViaCepService) {}

  @Get(':cep')
  @Operation('espectadores:buscar')
  consultar(@Param('cep') cep: string) {
    return this.viacep.consultar(cep);
  }
}
