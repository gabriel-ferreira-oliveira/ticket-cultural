import {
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
  BadRequestException,
  UseFilters,
} from '@nestjs/common';
import { Operation } from '../auth/permissions/operation.decorator';
import { CurrentUser } from '../common/crud/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/crud/crud.types';
import {
  CriarEspectadorDto,
  AtualizarEspectadorDto,
} from './dto/espectador.dto';
import { EspectadoresService } from './espectadores.service';
import { ErroPersistenciaEspectadorFilter } from './infrastructure/http/filtros/erro-persistencia-espectador.filter';

@Controller('espectadores')
@UseFilters(ErroPersistenciaEspectadorFilter)
export class EspectadoresController {
  constructor(private readonly service: EspectadoresService) {}

  @Post()
  @Operation('espectadores:cadastrar')
  criar(
    @Body() dto: CriarEspectadorDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ) {
    return this.service.create(dto, user);
  }

  @Get('busca')
  @Operation('espectadores:buscar')
  buscar(
    @Query('q') q = '',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.pesquisar(
      q,
      this.positivo(page, 1, 1000000),
      this.positivo(limit, 20, 100),
    );
  }

  @Get()
  @Operation('espectadores:listar')
  listar(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.service.listar(
      this.positivo(page, 1, 1000000),
      this.positivo(limit, 20, 100),
    );
  }

  @Get(':id')
  @Operation('espectadores:buscar')
  detalhar(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser | null,
  ) {
    return this.service.findOne(id, user);
  }

  @Patch(':id')
  @Operation('espectadores:editar')
  editar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AtualizarEspectadorDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ) {
    return this.service.update(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(204)
  @Operation('espectadores:desabilitar')
  desabilitar(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('version') version: string,
    @CurrentUser() user: AuthenticatedUser | null,
  ) {
    return this.service.remove(
      id,
      this.positivo(version, 0, Number.MAX_SAFE_INTEGER),
      user,
    );
  }

  private positivo(
    valor: string | undefined,
    padrao: number,
    maximo: number,
  ): number {
    const numero = valor === undefined ? padrao : Number(valor);
    if (!Number.isSafeInteger(numero) || numero < 1 || numero > maximo)
      throw new BadRequestException(
        'Parâmetro de paginação ou versão inválido',
      );
    return numero;
  }
}
