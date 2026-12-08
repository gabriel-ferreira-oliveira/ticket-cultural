import {
  Controller,
  Post,
  Get,
  UseGuards,
  Request,
  Body,
  HttpStatus,
  Logger,
  HttpCode,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import * as express from 'express';
import { ConsultarRolesUsuario } from './application/use-cases/consultar-roles-usuario.use-case';
import { GerarToken } from './application/use-cases/gerar-token.use-case';
import { RedefinirSenha } from './application/use-cases/redefinir-senha.use-case';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from '../common/crud/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/crud/crud.types';
import { BusinessException } from '../common/exceptions/business.exception';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { UsuarioAutenticado } from './domain/usuario-autenticavel';
import {
  MENSAGEM_RECUPERACAO_GENERICA,
  SolicitarRecuperacaoSenha,
} from './application/use-cases/solicitar-recuperacao-senha.use-case';
import { mapearErroDeAutenticacao } from './infrastructure/mappers/auth-error.mapper';
import { TrocarSenhaPrimeiroAcesso } from './application/use-cases/trocar-senha-primeiro-acesso.use-case';
import { FirstAccessResetPasswordDto } from './dto/first-access-reset-password.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly gerarToken: GerarToken,
    private readonly consultarRolesUsuario: ConsultarRolesUsuario,
    private readonly solicitarRecuperacaoSenha: SolicitarRecuperacaoSenha,
    private readonly redefinirSenha: RedefinirSenha,
    private readonly trocarSenhaPrimeiroAcesso: TrocarSenhaPrimeiroAcesso,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get('me/roles')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Listar permissões do usuário logado',
    description:
      'Retorna as roles efetivas e ordenadas obtidas através dos perfis atribuídos.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de roles retornada com sucesso.',
    schema: {
      properties: {
        roles: {
          type: 'array',
          items: { type: 'string' },
          example: ['perfis:read', 'users:read'],
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Token JWT ausente ou inválido.',
  })
  async getMyRoles(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ roles: string[] }> {
    return this.consultarRolesUsuario.executar(user.id);
  }

  @UseGuards(LocalAuthGuard)
  @Post('login')
  @ApiOperation({
    summary: 'Autenticação de usuário',
    description:
      'Valida e-mail e senha e retorna o token JWT para acesso autenticado.',
  })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Autenticação realizada com sucesso.',
    schema: {
      properties: {
        access_token: {
          type: 'string',
          example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description:
      'Credenciais inválidas (AUTH_INVALID_CREDENTIALS) ou usuário inativo (AUTH_USER_INACTIVE).',
  })
  async login(@Request() req: express.Request) {
    if (!req.user) {
      throw new BusinessException(
        'Usuário não autenticado',
        'AUTH_UNAUTHORIZED',
      );
    }
    const usuario = req.user as UsuarioAutenticado;
    return {
      ...(await this.gerarToken.executar(usuario)),
      exigeAlteracaoSenha: usuario.exigeAlteracaoSenha,
    };
  }

  @Post('forgot-password')
  @ApiOperation({
    summary: 'Solicitação de recuperação de senha',
    description:
      'Dispara e-mail com token temporário para redefinição de senha.',
  })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Mensagem genérica confirmando o processamento do pedido.',
    schema: {
      properties: {
        message: {
          type: 'string',
          example: 'Se o e-mail existir, um link de recuperação será enviado.',
        },
      },
    },
  })
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    const { email } = forgotPasswordDto;
    try {
      return await this.solicitarRecuperacaoSenha.executar(email);
    } catch (error) {
      if (
        error instanceof BusinessException &&
        error.code === 'EMAIL_SEND_FAILED'
      ) {
        this.logger.warn(
          `Falha ao enviar e-mail de recuperação para ${email}: ${error.message}`,
        );
        return { message: MENSAGEM_RECUPERACAO_GENERICA };
      }
      throw error;
    }
  }

  @Post('reset-password')
  @ApiOperation({
    summary: 'Redefinição de senha com token',
    description:
      'Atualiza a senha do usuário utilizando o token recebido por e-mail.',
  })
  @ApiBody({ type: ResetPasswordDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Senha atualizada com sucesso.',
    schema: {
      properties: {
        message: {
          type: 'string',
          example: 'Senha redefinida com sucesso.',
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Token inválido ou expirado (AUTH_INVALID_TOKEN).',
  })
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    const { token, newPassword } = resetPasswordDto;
    try {
      return await this.redefinirSenha.executar(token, newPassword);
    } catch (erro) {
      throw mapearErroDeAutenticacao(erro);
    }
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @Post('change-password-first-access')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Troca de senha no primeiro acesso',
    description:
      'Atualiza a senha do usuário no primeiro acesso, utilizando o token recebido por e-mail.',
  })
  @ApiBody({ type: FirstAccessResetPasswordDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Senha atualizada com sucesso.',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'JWT ausente, inválido ou expirado.',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Troca não pendente ou nova senha igual à senha atual.',
  })
  async changePasswordFirstAccess(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: FirstAccessResetPasswordDto,
  ) {
    try {
      return await this.trocarSenhaPrimeiroAcesso.executar(
        user.id,
        dto.novaSenha,
      );
    } catch (erro) {
      throw mapearErroDeAutenticacao(erro);
    }
  }
}
