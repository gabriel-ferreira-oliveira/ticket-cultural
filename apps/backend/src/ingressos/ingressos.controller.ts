import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { ComprovanteIngressoDto, EventoResumoDto } from '@repo/utils';
import { Operation } from '../auth/permissions/operation.decorator';
import { createCrudController } from '../common/crud/create-crud-controller';
import { CurrentUser } from '../common/crud/decorators/current-user.decorator';
import type { AuthenticatedUser, CrudId } from '../common/crud/crud.types';
import { DtoValidationPipe } from '../common/crud/pipes/dto-validation.pipe';
import { BusinessException } from '../common/exceptions/business.exception';
import { CancelarIngressoDto } from './dto/cancelar-ingresso.dto';
import { EmitirIngressoDto } from './dto/emitir-ingresso.dto';
import { ReimprimirIngressoDto } from './dto/reimprimir-ingresso.dto';
import { TrocarAssentoDto } from './dto/trocar-assento.dto';
import { Ingresso } from './entities/ingresso.entity';
import { ingressoCrudConfig } from './ingressos.config';
import { IngressosService } from './ingressos.service';

const BaseCrudController = createCrudController(ingressoCrudConfig);

@ApiBearerAuth('JWT-auth')
@ApiTags('ingressos')
@Controller('ingressos')
export class IngressosController extends BaseCrudController {
  constructor(private readonly ingressosService: IngressosService) {
    super(ingressosService, ingressosService);
  }

  @Get('eventos/disponiveis')
  @Operation('ingressos:emitir')
  @ApiOperation({ summary: 'Lista os eventos disponíveis para emissão' })
  @ApiResponse({ status: HttpStatus.OK })
  async eventosDisponiveis(): Promise<EventoResumoDto[]> {
    return this.ingressosService.listarEventosDisponiveis();
  }

  @Get('eventos/:id')
  @Operation('ingressos:read')
  @ApiOperation({ summary: 'Obtém os dados do evento de um ingresso' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK })
  async evento(@Param('id') id: string): Promise<EventoResumoDto> {
    return this.ingressosService.obterEvento(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Operation('ingressos:emitir')
  @ApiOperation({ summary: 'Emite um ingresso com reserva atômica' })
  @ApiResponse({ status: HttpStatus.CREATED, type: Ingresso })
  @ApiResponse({ status: HttpStatus.CONFLICT })
  @ApiResponse({ status: HttpStatus.UNPROCESSABLE_ENTITY })
  async create(
    @Body(new DtoValidationPipe(EmitirIngressoDto)) dto: EmitirIngressoDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<Ingresso> {
    return this.ingressosService.emitir(dto, user);
  }

  @Patch(':id')
  @Operation('ingressos:update')
  @ApiOperation({ summary: 'Atualização genérica desabilitada' })
  update(
    @Param('id', ParseIntPipe) _id: CrudId,
    @Body() _dto: unknown,
    @CurrentUser() _user: AuthenticatedUser | null,
  ): Promise<never> {
    throw new BusinessException(
      'O ingresso só pode ser alterado por cancelamento ou troca de assento',
      'TICKET_WRITE_NOT_ALLOWED',
      HttpStatus.METHOD_NOT_ALLOWED,
    );
  }

  @Delete(':id')
  @Operation('ingressos:delete')
  @ApiOperation({ summary: 'Exclusão genérica desabilitada' })
  remove(
    @Param('id', ParseIntPipe) _id: CrudId,
    @Query('version') _version: unknown,
    @CurrentUser() _user: AuthenticatedUser | null,
  ): Promise<never> {
    throw new BusinessException(
      'O ingresso não pode ser excluído; use o cancelamento',
      'TICKET_WRITE_NOT_ALLOWED',
      HttpStatus.METHOD_NOT_ALLOWED,
    );
  }

  @Post(':id/reimprimir')
  @Operation('ingressos:reimprimir')
  @ApiOperation({ summary: 'Reimprime a via do ingresso' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: HttpStatus.OK })
  async reimprimir(
    @Param('id', ParseIntPipe) id: number,
    @Body(new DtoValidationPipe(ReimprimirIngressoDto))
    dto: ReimprimirIngressoDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<ComprovanteIngressoDto> {
    return this.ingressosService.reimprimir(id, dto, user);
  }

  @Post(':id/cancelar')
  @Operation('ingressos:cancelar')
  @ApiOperation({ summary: 'Cancela um ingresso válido' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: HttpStatus.OK, type: Ingresso })
  async cancelar(
    @Param('id', ParseIntPipe) id: number,
    @Body(new DtoValidationPipe(CancelarIngressoDto))
    dto: CancelarIngressoDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<Ingresso> {
    return this.ingressosService.cancelar(id, dto, user);
  }

  @Post(':id/trocar-assento')
  @Operation('ingressos:trocar-assento')
  @ApiOperation({ summary: 'Troca os assentos do ingresso inteiro' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: HttpStatus.OK, type: Ingresso })
  async trocarAssento(
    @Param('id', ParseIntPipe) id: number,
    @Body(new DtoValidationPipe(TrocarAssentoDto)) dto: TrocarAssentoDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<Ingresso> {
    return this.ingressosService.trocar(id, dto, user);
  }

  @Get(':id/comprovante')
  @Operation('ingressos:read')
  @ApiOperation({ summary: 'Obtém os dados do comprovante em 80 mm' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: HttpStatus.OK })
  async comprovante(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ComprovanteIngressoDto> {
    return this.ingressosService.obterComprovante(id);
  }
}
