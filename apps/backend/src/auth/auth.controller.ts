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
  Inject,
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
import { PermitirSenhaPendente } from './permissions/permitir-senha-pendente.decorator';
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
import { VerificarCodigoRecuperacao } from './application/use-cases/verificar-codigo-recuperacao.use-case';
import { FirstAccessResetPasswordDto } from './dto/first-access-reset-password.dto';
import { VerifyRecoveryCodeDto } from './dto/verify-recovery-code.dto';
import {
  LOG_ACESSO_PORT,
  type LogAcessoPort,
} from '../auditoria/application/ports/log-acesso.port';
import { PermissionsService } from './permissions/permissions.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly gerarToken: GerarToken,
    private readonly consultarRolesUsuario: ConsultarRolesUsuario,
    private readonly solicitarRecuperacaoSenha: SolicitarRecuperacaoSenha,
    private readonly redefinirSenha: RedefinirSenha,
    private readonly verificarCodigoRecuperacao: VerificarCodigoRecuperacao,
    private readonly trocarSenhaPrimeiroAcesso: TrocarSenhaPrimeiroAcesso,
    @Inject(LOG_ACESSO_PORT)
    private readonly logAcesso: LogAcessoPort,
    private readonly permissionsService: PermissionsService,
  ) { }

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
  ): Promise<{ roles: string[]; perfil: 1 | 2 | null }> {
    const { roles } = await this.consultarRolesUsuario.executar(user.id);
    const perfil = await this.permissionsService.getPerfil(user.id);

    return { roles, perfil };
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
      'Credenciais inválidas (AUTH_INVALID_CREDENTIALS) ou conta temporariamente bloqueada (AUTH_ACCOUNT_LOCKED).',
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
      'Gera e envia por e-mail um código de 6 dígitos, com validade de 5 minutos.',
  })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Mensagem genérica confirmando o processamento do pedido.',
    schema: {
      properties: {
        message: {
          type: 'string',
          example: 'Código enviado para o e-mail caso seja cadastrado.',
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

  @Post('verify-recovery-code')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Validar código de recuperação de senha',
    description:
      'Valida o código de 6 dígitos enviado por e-mail antes de permitir a redefinição.',
  })
  @ApiBody({ type: VerifyRecoveryCodeDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Código válido.',
    schema: {
      properties: {
        valido: { type: 'boolean', example: true },
        expiraEm: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Código inválido, expirado ou sem tentativas.',
  })
  async verifyRecoveryCode(@Body() dto: VerifyRecoveryCodeDto) {
    try {
      return await this.verificarCodigoRecuperacao.executar(
        dto.email,
        dto.codigo,
      );
    } catch (erro) {
      throw mapearErroDeAutenticacao(erro);
    }
  }

  @Post('reset-password')
  @ApiOperation({
    summary: 'Redefinição de senha com código',
    description:
      'Atualiza a senha do usuário utilizando o código de recuperação enviado por e-mail.',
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
    description: 'Código inválido, expirado ou sem tentativas.',
  })
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    const { email, codigo, novaSenha, confirmarNovaSenha } = resetPasswordDto;
    try {
      return await this.redefinirSenha.executar(
        email,
        codigo,
        novaSenha,
        confirmarNovaSenha,
      );
    } catch (erro) {
      throw mapearErroDeAutenticacao(erro);
    }
  }

  @UseGuards(JwtAuthGuard)
  @PermitirSenhaPendente()
  @ApiBearerAuth('JWT-auth')
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Encerrar a sessão do usuário' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Sessão encerrada.',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'JWT ausente ou inválido.',
  })
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Request() req: express.Request,
  ): Promise<void> {
    try {
      await this.logAcesso.registrarEvento({
        usuarioId: user.id,
        email: user.email,
        evento: 'LOGOUT',
        origem: req.ip ?? null,
        userAgent: req.headers['user-agent'] ?? null,
      });
    } catch {
      // O logout não deve falhar por causa do registro de auditoria.
    }
  }

  @UseGuards(JwtAuthGuard)
  @PermitirSenhaPendente()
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
      const resultado = await this.trocarSenhaPrimeiroAcesso.executar(
        user.id,
        dto.novaSenha,
        dto.confirmarNovaSenha,
      );
      const { access_token } = await this.gerarToken.executar({
        id: user.id,
        email: user.email,
        nome: user.nome,
        ativo: true,
        exigeAlteracaoSenha: false,
      });

      return {
        ...resultado,
        access_token,
        exigeAlteracaoSenha: false,
      };
    } catch (erro) {
      throw mapearErroDeAutenticacao(erro);
    }
  }
}
