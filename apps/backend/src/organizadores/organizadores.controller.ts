import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { createCrudController } from '../common/crud/create-crud-controller';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { ExecutarEscritaCrud } from '../common/crud/application/use-cases/executar-escrita-crud.use-case';
import { CurrentUser } from '../common/crud/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/crud/crud.types';
import { Operation } from '../auth/permissions/operation.decorator';
import { Organizador } from './organizador.entity';
import {
  CreateOrganizadorDto,
  UpdateOrganizadorDto,
} from './dto/organizador.dto';
import { organizadorCrudConfig } from './organizador.config';
import { OrganizadoresService } from './organizadores.service';

const BaseCrudController = createCrudController(organizadorCrudConfig);

@ApiBearerAuth('JWT-auth')
@ApiTags('organizadores')
@Controller('organizadores')
export class OrganizadoresController extends BaseCrudController {
  constructor(
    executarEscritaCrud: ExecutarEscritaCrud<
      Organizador,
      CreateOrganizadorDto,
      UpdateOrganizadorDto
    >,
    consultarCrud: ConsultarCrud<Organizador>,
    private readonly organizadoresService: OrganizadoresService,
  ) {
    super(executarEscritaCrud, consultarCrud);
  }

  @Get('opcoes')
  @HttpCode(HttpStatus.OK)
  @Operation('organizadores:read')
  @ApiOperation({ summary: 'Listar organizadores ativos para vínculos' })
  async opcoes(): Promise<Organizador[]> {
    return this.organizadoresService.listarAtivos();
  }

  @Patch(':id/reativar')
  @HttpCode(HttpStatus.OK)
  @Operation('organizadores:activate')
  @ApiOperation({ summary: 'Reativar organizador desabilitado' })
  async reativar(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('version') version: string,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<Organizador> {
    const parsedVersion = Number(version);
    return this.organizadoresService.reativar(id, parsedVersion, user);
  }

  @Get('opcoes/desativados')
  @HttpCode(HttpStatus.OK)
  @Operation('organizadores:read')
  @ApiOperation({ summary: 'Buscar os organizadores inativos' })
  async desativados(): Promise<Organizador[]> {
    return this.organizadoresService.listarInativos();
  }
}
