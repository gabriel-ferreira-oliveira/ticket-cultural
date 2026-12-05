import {
  Controller,
  Post,
  Patch,
  Param,
  ParseUUIDPipe,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { createCrudController } from '../common/crud/create-crud-controller';
import { User } from './entities/user.entity';
import {
  CreateManagedUserDto,
  UpdateManagedUserDto,
} from './dto/managed-user.dto';
import { userCrudConfig } from './user.config';
import { Operation } from '../auth/permissions/operation.decorator';
import { SolicitarRecuperacaoSenhaAdministrativa } from '../auth/application/use-cases/solicitar-recuperacao-senha-administrativa.use-case';
import { AtivarUsuario } from './application/use-cases/ativar-usuario.use-case';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { ExecutarEscritaCrud } from '../common/crud/application/use-cases/executar-escrita-crud.use-case';
import { CurrentUser } from '../common/crud/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/crud/crud.types';

const BaseCrudController = createCrudController(userCrudConfig);

@ApiBearerAuth('JWT-auth')
@ApiTags('users')
@Controller('users')
export class UsersController extends BaseCrudController {
  constructor(
    executarEscritaCrud: ExecutarEscritaCrud<
      User,
      CreateManagedUserDto,
      UpdateManagedUserDto
    >,
    consultarCrud: ConsultarCrud<User>,
    private readonly ativarUsuario: AtivarUsuario,
    private readonly solicitarRecuperacaoSenhaAdministrativa: SolicitarRecuperacaoSenhaAdministrativa,
  ) {
    super(executarEscritaCrud, consultarCrud);
  }

  @Patch(':id/activate')
  @Operation('users:activate')
  @ApiOperation({
    summary: 'Ativar usuário',
    description:
      'Ativa um usuário cadastrado permitindo o acesso ao sistema. Exige a role "users:activate".',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'UUID do usuário',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Usuário ativado com sucesso.',
    type: User,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token JWT ausente ou inválido.',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado (exige role "users:activate").',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Usuário não encontrado.',
  })
  activate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.ativarUsuario.executar(id, actor?.id ?? null);
  }

  @Post(':id/reset-password')
  @Operation('users:reset-password')
  @ApiOperation({
    summary: 'Disparar redefinição administrativa de senha',
    description:
      'Gera um token de recuperação e envia por e-mail para o usuário informado. Exige a role "users:reset-password".',
  })
  @ApiParam({
    name: 'id',
    type: String,
    format: 'uuid',
    description: 'UUID do usuário',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'E-mail de recuperação disparado com sucesso.',
    schema: {
      properties: {
        message: {
          type: 'string',
          example: 'E-mail de recuperação de senha enviado com sucesso.',
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token JWT ausente ou inválido.',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Acesso negado (exige role "users:reset-password").',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Usuário não encontrado.',
  })
  async resetPassword(@Param('id', ParseUUIDPipe) id: string) {
    return this.solicitarRecuperacaoSenhaAdministrativa.executar(id);
  }
}
