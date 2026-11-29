import { Test, TestingModule } from '@nestjs/testing';
import { BusinessException } from '../common/exceptions/business.exception';
import { GerarToken } from './application/use-cases/gerar-token.use-case';
import { ValidarCredenciais } from './application/use-cases/validar-credenciais.use-case';
import { AuthService } from './auth.service';
import { CredenciaisInvalidasError } from './domain/errors/credenciais-invalidas.error';
import { UsuarioInativoError } from './domain/errors/usuario-inativo.error';
import { UsuarioAutenticado } from './domain/usuario-autenticavel';

describe('AuthService', () => {
  let service: AuthService;
  let validarCredenciais: {
    executar: jest.Mock;
  };
  let gerarToken: {
    executar: jest.Mock;
  };

  const usuario: UsuarioAutenticado = {
    id: '1',
    email: 'test@test.com',
    nome: 'Test',
    ativo: true,
  };

  beforeEach(async () => {
    validarCredenciais = {
      executar: jest.fn(),
    };
    gerarToken = {
      executar: jest.fn().mockResolvedValue({ access_token: 'token_xyz' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: ValidarCredenciais, useValue: validarCredenciais },
        { provide: GerarToken, useValue: gerarToken },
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
});
