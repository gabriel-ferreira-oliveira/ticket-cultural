import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Put,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ASSENTO_ROLES } from '@repo/utils';
import { CurrentUser } from '../../../../common/crud/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../../../common/crud/crud.types';
import { BusinessException } from '../../../../common/exceptions/business.exception';
import { Operation } from '../../../../auth/permissions/operation.decorator';
import { DestacarAssentos } from '../../../application/use-cases/destacar-assentos.use-case';
import { RemoverDestaque } from '../../../application/use-cases/remover-destaque.use-case';
import { DestacarAssentosTvDto } from '../dto/destacar-assentos.dto';
import { mapearErroTv } from '../mappers/tv-error.mapper';

@ApiBearerAuth('JWT-auth')
@ApiTags('tv')
@Controller('eventos')
export class TvDestaqueController {
  constructor(
    private readonly destacarAssentos: DestacarAssentos,
    private readonly removerDestaque: RemoverDestaque,
  ) {}

  @Put(':eventoId/destaque')
  @Operation(ASSENTO_ROLES.read)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Destacar assentos na TV' })
  @ApiParam({ name: 'eventoId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT })
  async atualizar(
    @Param('eventoId', ParseUUIDPipe) eventoId: string,
    @Body() dto: DestacarAssentosTvDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<void> {
    try {
      await this.destacarAssentos.executar(
        this.atorId(user),
        eventoId,
        dto.assentoIds,
      );
    } catch (erro) {
      throw mapearErroTv(erro);
    }
  }

  @Delete(':eventoId/destaque')
  @Operation(ASSENTO_ROLES.read)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Limpar o destaque do guichê na TV' })
  @ApiParam({ name: 'eventoId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT })
  async limpar(
    @Param('eventoId', ParseUUIDPipe) eventoId: string,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<void> {
    try {
      await this.removerDestaque.executar(this.atorId(user), eventoId);
    } catch (erro) {
      throw mapearErroTv(erro);
    }
  }

  private atorId(user: AuthenticatedUser | null): string {
    if (!user || user.id === undefined || user.id === null) {
      throw new BusinessException(
        'Não autenticado',
        'UNAUTHORIZED',
        HttpStatus.UNAUTHORIZED,
      );
    }
    return String(user.id);
  }
}
