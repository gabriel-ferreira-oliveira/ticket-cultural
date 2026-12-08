import { Controller, Get, Post, HttpCode, HttpStatus } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { FuncionalidadeGroupDto, RolesSyncResultDto } from '@repo/utils';
import { Operation } from '../auth/permissions/operation.decorator';
import { ConsultarCatalogoRoles } from './application/use-cases/consultar-catalogo-roles.use-case';
import { SincronizarCatalogoRoles } from './application/use-cases/sincronizar-catalogo-roles.use-case';

@ApiBearerAuth('JWT-auth')
@ApiTags('roles')
@Controller('roles')
export class RolesCatalogController {
  constructor(
    private readonly consultarCatalogoRoles: ConsultarCatalogoRoles,
    private readonly sincronizarCatalogoRoles: SincronizarCatalogoRoles,
  ) {}

  @Get()
  @Operation('perfis:read')
  @ApiOperation({
    summary: 'Catálogo de funcionalidades e ações do sistema',
    description:
      'Retorna as funcionalidades ativas e suas ações registradas no sistema, agrupadas e ordenadas. Exige a role "perfis:read".',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Catálogo de funcionalidades e ações retornado com sucesso.',
  })
  async getRoles(): Promise<{ funcionalidades: FuncionalidadeGroupDto[] }> {
    return this.consultarCatalogoRoles.executar();
  }

  @Post('sync')
  @HttpCode(HttpStatus.OK)
  @Operation('perfis:sync')
  @ApiOperation({
    summary: 'Sincronizar catálogo de permissões com a base de dados',
    description:
      'Compara o catálogo em código com as tabelas relacionais, aplicando adições, soft deletes e vinculando ao perfil Administrador. Exige a role "perfis:sync".',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Sincronização executada com sucesso.',
  })
  async syncRoles(): Promise<RolesSyncResultDto> {
    return this.sincronizarCatalogoRoles.executar();
  }
}
