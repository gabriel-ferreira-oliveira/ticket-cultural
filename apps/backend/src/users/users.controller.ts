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
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Operation } from '../auth/permissions/operation.decorator';
import { CurrentUser } from '../common/crud/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/crud/crud.types';
import { BusinessException } from '../common/exceptions/business.exception';
import { CadastrarUsuarioUseCase } from './application/use-cases/cadastrar-usuario.use-case';
import { ConsultarUsuariosUseCase } from './application/use-cases/consultar-usuarios.use-case';
import { AtualizarUsuarioUseCase } from './application/use-cases/atualizar-usuario.use-case';
import { AlterarStatusUsuarioUseCase } from './application/use-cases/alterar-status-usuario.use-case';
import { RedefinirSenhaAdministrativa } from './application/use-cases/redefinir-senha-administrativa.use-case';
import type { CadastrarUsuarioInput } from './application/dto/cadastrar-usuario.input';
import type {
  AtualizarUsuarioInput,
  ConsultaUsuariosInput,
  UsuarioAdministradoOutput,
  UsuarioResumoOutput,
} from './application/dto/usuario-administrado.output';
import type { UsuarioCriadoOutput } from './application/dto/usuario-criado.output';
import { UsuarioAdministracaoError } from './domain/errors/usuario-administracao.error';
import { UsuarioDomainError } from './domain/errors/usuario-domain.errors';
import { AtualizarUsuarioDto } from './dto/atualizar-usuario.dto';
import { CadastrarUsuarioDto } from './dto/cadastrar-usuario.dto';
import { ResetPasswordAdminDto } from './dto/reset-password-admin.dto';

@ApiBearerAuth('JWT-auth')
@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(
    private readonly cadastrarUsuario: CadastrarUsuarioUseCase,
    private readonly consultarUsuarios: ConsultarUsuariosUseCase,
    private readonly atualizarUsuario: AtualizarUsuarioUseCase,
    private readonly alterarStatusUsuario: AlterarStatusUsuarioUseCase,
    private readonly redefinirSenhaAdministrativa: RedefinirSenhaAdministrativa,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Operation('users:create')
  @ApiOperation({ summary: 'Cadastrar usuário pela administração' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Usuário criado.' })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'E-mail, CPF ou telefone já cadastrado.',
  })
  async cadastrar(
    @Body() dto: CadastrarUsuarioDto,
    @CurrentUser() ator: AuthenticatedUser | null,
  ): Promise<UsuarioCriadoOutput> {
    const atorId = this.obterIdNumericoDoAtor(ator);
    const dados: CadastrarUsuarioInput = {
      ...dto,
      dataNascimento: new Date(dto.dataNascimento),
    };
    try {
      return await this.cadastrarUsuario.executar(dados, atorId);
    } catch (erro: unknown) {
      this.mapearErro(erro);
    }
  }

  @Get()
  @Operation('users:read')
  @ApiOperation({ summary: 'Listar usuários' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'ativo', required: false, type: Boolean })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista paginada sem dados de senha.',
  })
  listar(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('ativo') ativo?: string,
    @CurrentUser() ator?: AuthenticatedUser | null,
  ) {
    const input: ConsultaUsuariosInput = {
      pagina: this.numeroQuery(page, 1, 'page'),
      limite: this.numeroQuery(limit, 20, 'limit', 100),
      busca: search?.trim() || undefined,
      ativo: this.booleanQuery(ativo),
    };
    return this.consultarUsuarios.listar(
      input,
      this.obterIdNumericoDoAtor(ator ?? null),
    );
  }

  @Post('verificar-duplicidade')
  @HttpCode(HttpStatus.OK)
  @Operation('users:update-self')
  async verificarDuplicidade(
    @Body() dados: { campo?: unknown; valor?: unknown; usuarioId?: unknown },
    @CurrentUser() ator: AuthenticatedUser | null,
  ) {
    const campo = dados.campo;
    if (
      (campo !== 'email' && campo !== 'cpf' && campo !== 'telefone') ||
      typeof dados.valor !== 'string' ||
      !dados.valor.trim() ||
      (dados.usuarioId != null &&
        (!Number.isSafeInteger(dados.usuarioId) ||
          Number(dados.usuarioId) <= 0))
    ) {
      throw new BusinessException(
        'Dados inválidos',
        'DADOS_INVALIDOS',
        HttpStatus.BAD_REQUEST,
      );
    }
    try {
      return {
        duplicado: await this.consultarUsuarios.verificarDuplicidade(
          campo,
          dados.valor,
          this.obterIdNumericoDoAtor(ator),
          dados.usuarioId == null ? null : Number(dados.usuarioId),
        ),
      };
    } catch (erro: unknown) {
      this.mapearErro(erro);
    }
  }

  @Get(':id')
  @Operation('users:read')
  @ApiOperation({ summary: 'Consultar usuário pelo ID numérico' })
  @ApiParam({ name: 'id', type: Number, description: 'ID numérico do usuário' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Dados do usuário sem senha ou hash.',
  })
  async buscar(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() ator: AuthenticatedUser | null,
  ): Promise<UsuarioResumoOutput> {
    const atorId = this.obterIdNumericoDoAtor(ator);
    try {
      return await this.consultarUsuarios.buscar(id, atorId);
    } catch (erro: unknown) {
      this.mapearErro(erro);
    }
  }

  @Patch(':id')
  @Operation('users:update-self')
  @ApiOperation({ summary: 'Editar usuário usando ID numérico' })
  @ApiParam({ name: 'id', type: Number, description: 'ID numérico do usuário' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Usuário atualizado.' })
  async atualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AtualizarUsuarioDto,
    @CurrentUser() ator: AuthenticatedUser | null,
  ): Promise<UsuarioAdministradoOutput> {
    const atorId = this.obterIdNumericoDoAtor(ator);
    const dados = { ...dto } as AtualizarUsuarioInput;
    try {
      return await this.atualizarUsuario.executar(id, atorId, dados);
    } catch (erro: unknown) {
      this.mapearErro(erro);
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Operation('users:delete')
  @ApiOperation({ summary: 'Desativar usuário (exclusão lógica)' })
  @ApiParam({ name: 'id', type: Number, description: 'ID numérico do usuário' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Usuário desativado.',
  })
  async desativar(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() ator: AuthenticatedUser | null,
  ): Promise<void> {
    const atorId = this.obterIdNumericoDoAtor(ator);
    try {
      await this.alterarStatusUsuario.desativar(id, atorId);
    } catch (erro: unknown) {
      this.mapearErro(erro);
    }
  }

  @Patch(':id/activate')
  @Operation('users:activate')
  @ApiOperation({ summary: 'Reativar usuário pelo ID numérico' })
  @ApiParam({ name: 'id', type: Number, description: 'ID numérico do usuário' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Usuário reativado.' })
  async ativar(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() ator: AuthenticatedUser | null,
  ): Promise<UsuarioAdministradoOutput> {
    const atorId = this.obterIdNumericoDoAtor(ator);
    try {
      return await this.alterarStatusUsuario.ativar(id, atorId);
    } catch (erro: unknown) {
      this.mapearErro(erro);
    }
  }

  @Post(':id/reset-password')
  @Operation('users:reset-password')
  @ApiOperation({
    summary: 'Definir senha temporária pelo Administrador',
    description:
      'Define uma senha temporária; o usuário deverá trocá-la no próximo login, inclusive quando for Administrador.',
  })
  @ApiParam({ name: 'id', type: Number, description: 'ID numérico do usuário' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Senha temporária definida com sucesso.',
  })
  async resetPassword(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ResetPasswordAdminDto,
    @CurrentUser() ator: AuthenticatedUser | null,
  ): Promise<{ message: string }> {
    const atorId = this.obterIdNumericoDoAtor(ator);
    try {
      return await this.redefinirSenhaAdministrativa.executar(
        id,
        dto.novaSenha,
        dto.confirmarNovaSenha,
        atorId,
      );
    } catch (erro: unknown) {
      this.mapearErro(erro);
    }
  }

  private obterIdNumericoDoAtor(ator: AuthenticatedUser | null): number {
    const id = ator?.id;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) {
      throw new UnauthorizedException(
        'O token deve conter o ID numérico do usuário.',
      );
    }
    return id;
  }

  private numeroQuery(
    valor: string | undefined,
    padrao: number,
    campo: string,
    maximo = Number.MAX_SAFE_INTEGER,
  ): number {
    if (valor === undefined) return padrao;
    const numero = Number(valor);
    if (!Number.isSafeInteger(numero) || numero < 1 || numero > maximo) {
      throw new BusinessException(
        `Parâmetro ${campo} inválido`,
        'QUERY_INVALIDA',
        HttpStatus.BAD_REQUEST,
      );
    }
    return numero;
  }

  private booleanQuery(valor: string | undefined): boolean | undefined {
    if (valor === undefined) return undefined;
    if (valor === 'true') return true;
    if (valor === 'false') return false;
    throw new BusinessException(
      'Parâmetro ativo deve ser true ou false',
      'QUERY_INVALIDA',
      HttpStatus.BAD_REQUEST,
    );
  }

  private mapearErro(erro: unknown): never {
    if (erro instanceof UsuarioDomainError) {
      const status = [
        'EMAIL_DUPLICADO',
        'CPF_DUPLICADO',
        'TELEFONE_DUPLICADO',
      ].includes(erro.codigo)
        ? HttpStatus.CONFLICT
        : HttpStatus.BAD_REQUEST;
      throw new BusinessException(erro.message, erro.codigo, status);
    }
    if (erro instanceof UsuarioAdministracaoError) {
      const status =
        erro.codigo === 'USUARIO_NAO_ENCONTRADO'
          ? HttpStatus.NOT_FOUND
          : [
                'EMAIL_DUPLICADO',
                'CPF_DUPLICADO',
                'TELEFONE_DUPLICADO',
                'ULTIMO_ADMINISTRADOR',
              ].includes(erro.codigo)
            ? HttpStatus.CONFLICT
            : HttpStatus.FORBIDDEN;
      throw new BusinessException(erro.message, erro.codigo, status);
    }
    throw erro;
  }
}
