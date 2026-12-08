import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { Operation } from '../../auth/permissions/operation.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { ViaCepService } from './viacep.service';

@Controller('cep')
export class CepController {
  constructor(private readonly viacep: ViaCepService) {}

  @Get(':cep')
  @Operation('espectadores:buscar')
  consultar(@Param('cep') cep: string) {
    return this.viacep.consultar(cep);
  }

  @Get('usuarios/:cep')
  @UseGuards(JwtAuthGuard)
  consultarParaUsuario(@Param('cep') cep: string) {
    return this.viacep.consultar(cep);
  }
}
