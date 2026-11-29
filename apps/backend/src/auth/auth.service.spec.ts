import { Test, TestingModule } from '@nestjs/testing';
import { BusinessException } from '../common/exceptions/business.exception';
import { CadastrarUsuario } from './application/use-cases/cadastrar-usuario.use-case';
import { ConsultarRolesUsuario } from './application/use-cases/consultar-roles-usuario.use-case';
import { GerarToken } from './application/use-cases/gerar-token.use-case';
import { RedefinirSenha } from './application/use-cases/redefinir-senha.use-case';
import { SolicitarRecuperacaoSenha } from './application/use-cases/solicitar-recuperacao-senha.use-case';
import { ValidarCredenciais } from './application/use-cases/validar-credenciais.use-case';
import { AuthService } from './auth.service';
import { CredenciaisInvalidasError } from './domain/errors/credenciais-invalidas.error';
import { TokenRecuperacaoInvalidoError } from './domain/errors/token-recuperacao-invalido.error';
import { UsuarioInativoError } from './domain/errors/usuario-inativo.error';
import { NovoUsuario, UsuarioCadastrado } from './domain/usuario-cadastro';
import { UsuarioAutenticado } from './domain/usuario-autenticavel';

describe('AuthService', () => {
  let service: AuthService;
  let validarCredenciais: {
    executar: jest.Mock;
  };
  let gerarToken: {
    executar: jest.Mock;
  };
  let cadastrarUsuario: {
    executar: jest.Mock;
  };
  let consultarRolesUsuario: {
    executar: jest.Mock;
  };
  let solicitarRecuperacaoSenha: {
    executar: jest.Mock;
  };
  let redefinirSenha: {
    executar: jest.Mock;
  };

  const usuario: UsuarioAutenticado = {
    id: '1',
    email: 'test@test.com',
    nome: 'Test',
    ativo: true,
  };

  const novoUsuario: NovoUsuario = {
    email: 'novo@ueg.br',
    nome: 'Novo Usuario',
    senha: 'senha123',
  };

  const usuarioCadastrado: UsuarioCadastrado = {
    id: '2',
    email: 'novo@ueg.br',
    nome: 'Novo Usuario',
    ativo: false,
  };

  beforeEach(async () => {
    validarCredenciais = {
      executar: jest.fn(),
    };
    gerarToken = {
      executar: jest.fn().mockResolvedValue({ access_token: 'token_xyz' }),
    };
    cadastrarUsuario = {
      executar: jest.fn().mockResolvedValue(usuarioCadastrado),
    };
    consultarRolesUsuario = {
      executar: jest.fn().mockResolvedValue({ roles: ['users:read'] }),
    };
    solicitarRecuperacaoSenha = {
      executar: jest.fn().mockResolvedValue({
        message: 'Se o e-mail existir, um link de recuperação será enviado.',
      }),
    };
    redefinirSenha = {
      executar: jest.fn().mockResolvedValue({
        message: 'Senha redefinida com sucesso.',
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: ValidarCredenciais, useValue: validarCredenciais },
        { provide: GerarToken, useValue: gerarToken },
        { provide: CadastrarUsuario, useValue: cadastrarUsuario },
        {
          provide: ConsultarRolesUsuario,
          useValue: consultarRolesUsuario,
        },
        {
          provide: SolicitarRecuperacaoSenha,
          useValue: solicitarRecuperacaoSenha,
        },
        { provide: RedefinirSenha, useValue: redefinirSenha },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('delega a validação ao caso de uso ValidarCredenciais', async () => {
      validarCredenciais.executar.mockResolvedValue(usuario);

      await expect(
        service.validateUser('test@test.com', '123456'),
      ).resolves.toBe(usuario);
      expect(validarCredenciais.executar).toHaveBeenCalledWith(
        'test@test.com',
        '123456',
      );
    });

    it('mapeia CredenciaisInvalidasError para AUTH_INVALID_CREDENTIALS', async () => {
      validarCredenciais.executar.mockRejectedValue(
        new CredenciaisInvalidasError(),
      );

      await expect(
        service.validateUser('test@test.com', '123456'),
      ).rejects.toMatchObject({
        message: 'E-mail/senha não confere',
        code: 'AUTH_INVALID_CREDENTIALS',
      });
    });

    it('mapeia UsuarioInativoError para AUTH_USER_INACTIVE', async () => {
      validarCredenciais.executar.mockRejectedValue(new UsuarioInativoError());

      const promise = service.validateUser('test@test.com', '123456');

      await expect(promise).rejects.toBeInstanceOf(BusinessException);
      await expect(promise).rejects.toMatchObject({
        message: 'Conta aguardando liberação do administrador',
        code: 'AUTH_USER_INACTIVE',
      });
    });

    it('propaga erros inesperados sem alteração', async () => {
      const erro = new Error('falha de banco');
      validarCredenciais.executar.mockRejectedValue(erro);

      await expect(
        service.validateUser('test@test.com', '123456'),
      ).rejects.toBe(erro);
    });
  });

  describe('login', () => {
    it('delega a geração do token ao caso de uso GerarToken', async () => {
      await expect(service.login(usuario)).resolves.toEqual({
        access_token: 'token_xyz',
      });
      expect(gerarToken.executar).toHaveBeenCalledWith(usuario);
    });
  });

  describe('registrar', () => {
    it('delega o cadastro ao caso de uso CadastrarUsuario', async () => {
      await expect(service.registrar(novoUsuario)).resolves.toBe(
        usuarioCadastrado,
      );
      expect(cadastrarUsuario.executar).toHaveBeenCalledWith(novoUsuario);
    });

    it('propaga erros de cadastro sem alteração', async () => {
      const erro = new BusinessException(
        'E-mail já está em uso',
        'AUTH_EMAIL_EXISTS',
        400,
      );
      cadastrarUsuario.executar.mockRejectedValue(erro);

      await expect(service.registrar(novoUsuario)).rejects.toBe(erro);
    });
  });

  describe('obterRoles', () => {
    it('delega a consulta ao caso de uso ConsultarRolesUsuario', async () => {
      await expect(service.obterRoles('2')).resolves.toEqual({
        roles: ['users:read'],
      });
      expect(consultarRolesUsuario.executar).toHaveBeenCalledWith('2');
    });

    it('propaga erros da consulta sem alteração', async () => {
      const erro = new Error('falha de banco');
      consultarRolesUsuario.executar.mockRejectedValue(erro);

      await expect(service.obterRoles('2')).rejects.toBe(erro);
    });
  });

  describe('solicitarRecuperacao', () => {
    it('delega a solicitação ao caso de uso SolicitarRecuperacaoSenha', async () => {
      await expect(
        service.solicitarRecuperacao('test@test.com'),
      ).resolves.toEqual({
        message: 'Se o e-mail existir, um link de recuperação será enviado.',
      });
      expect(solicitarRecuperacaoSenha.executar).toHaveBeenCalledWith(
        'test@test.com',
      );
    });

    it('propaga EMAIL_SEND_FAILED sem alteração', async () => {
      const erro = new BusinessException(
        'Não foi possível enviar o e-mail de recuperação',
        'EMAIL_SEND_FAILED',
        503,
      );
      solicitarRecuperacaoSenha.executar.mockRejectedValue(erro);

      await expect(service.solicitarRecuperacao('test@test.com')).rejects.toBe(
        erro,
      );
    });
  });

  describe('redefinirSenha', () => {
    it('delega a redefinição ao caso de uso RedefinirSenha', async () => {
      await expect(
        service.redefinirSenha('token-123', 'novaSenha123'),
      ).resolves.toEqual({
        message: 'Senha redefinida com sucesso.',
      });
      expect(redefinirSenha.executar).toHaveBeenCalledWith(
        'token-123',
        'novaSenha123',
      );
    });

    it('mapeia TokenRecuperacaoInvalidoError para AUTH_INVALID_TOKEN', async () => {
      redefinirSenha.executar.mockRejectedValue(
        new TokenRecuperacaoInvalidoError(),
      );

      await expect(
        service.redefinirSenha('token-123', 'novaSenha123'),
      ).rejects.toMatchObject({
        message: 'Token inválido ou expirado',
        code: 'AUTH_INVALID_TOKEN',
      });
    });

    it('propaga erros inesperados sem alteração', async () => {
      const erro = new Error('falha de banco');
      redefinirSenha.executar.mockRejectedValue(erro);

      await expect(
        service.redefinirSenha('token-123', 'novaSenha123'),
      ).rejects.toBe(erro);
    });
  });
});
