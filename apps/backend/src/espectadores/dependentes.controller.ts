import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseFilters,
} from '@nestjs/common';
import { Operation } from '../auth/permissions/operation.decorator';
import { CurrentUser } from '../common/crud/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/crud/crud.types';
import {
  AtualizarDependenteDto,
  CriarDependenteDto,
} from './dto/dependente.dto';
import { DependentesService } from './dependentes.service';
import { ErroPersistenciaEspectadorFilter } from './infrastructure/http/filtros/erro-persistencia-espectador.filter';

@Controller('espectadores/:espectadorId/dependentes')
@UseFilters(ErroPersistenciaEspectadorFilter)
export class DependentesController {
  constructor(private readonly service: DependentesService) {}

  @Post()
  @Operation('espectadores:editar')
  criar(
    @Param('espectadorId', ParseUUIDPipe) titular: string,
    @Body() dto: CriarDependenteDto,
    @CurrentUser() ator: AuthenticatedUser | null,
  ) {
    return this.service.criar(titular, dto, ator);
  }

  @Get()
  @Operation('espectadores:buscar')
  listar(
    @Param('espectadorId', ParseUUIDPipe) titular: string,
    @CurrentUser() ator: AuthenticatedUser | null,
  ) {
    return this.service.listar(titular, ator);
  }

  @Patch(':id')
  @Operation('espectadores:editar')
  atualizar(
    @Param('espectadorId', ParseUUIDPipe) titular: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AtualizarDependenteDto,
    @CurrentUser() ator: AuthenticatedUser | null,
  ) {
    return this.service.atualizar(titular, id, dto, ator);
  }

  @Delete(':id')
  @HttpCode(204)
  @Operation('espectadores:editar')
  remover(
    @Param('espectadorId', ParseUUIDPipe) titular: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('version') valor: string | undefined,
  ) {
    const version = valor === undefined ? NaN : Number(valor);
    if (!Number.isSafeInteger(version) || version < 1)
      throw new BadRequestException('A versão deve ser um inteiro positivo');
    return this.service.remover(titular, id, version);
  }
}

@Controller('tipos-deficiencia')
@UseFilters(ErroPersistenciaEspectadorFilter)
export class TiposDeficienciaController {
  constructor(private readonly service: DependentesService) {}

  @Get()
  @Operation('espectadores:cadastrar')
  listar() {
    return this.service.listarTipos();
  }
}
