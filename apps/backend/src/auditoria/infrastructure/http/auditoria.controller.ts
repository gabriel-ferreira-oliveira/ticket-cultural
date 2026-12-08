import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Operation } from '../../../auth/permissions/operation.decorator';
import { ConsultarLogsAcesso } from '../../application/use-cases/consultar-logs-acesso.use-case';
import type { ListaLogsAcesso } from '../../application/ports/log-acesso-consulta.port';

@ApiBearerAuth('JWT-auth')
@ApiTags('auditoria')
@Controller('auditoria')
export class AuditoriaController {
  constructor(private readonly consultarLogsAcesso: ConsultarLogsAcesso) {}

  @Get('logs-acesso')
  @Operation('logs:read')
  @ApiOperation({
    summary: 'Consultar logs de acesso',
    description:
      'Lista os registros de autenticação, falha, bloqueio, logout e expiração. Somente Administrador.',
  })
  consultar(
    @Query('page') pagina?: string,
    @Query('limit') limite?: string,
  ): Promise<ListaLogsAcesso> {
    return this.consultarLogsAcesso.executar({
      pagina: this.numero(pagina, 1),
      limite: this.numero(limite, 20),
    });
  }

  private numero(valor: string | undefined, padrao: number): number {
    if (valor === undefined) return padrao;
    const numero = Number(valor);
    return Number.isSafeInteger(numero) && numero > 0 ? numero : padrao;
  }
}
