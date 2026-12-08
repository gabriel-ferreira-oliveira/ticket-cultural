import type { Request } from 'express';
import { ValidationException } from '../../common/exceptions/validation.exception';
import { ValidarCredenciais } from '../application/use-cases/validar-credenciais.use-case';
import { CredenciaisInvalidasError } from '../domain/errors/credenciais-invalidas.error';
import { UsuarioInativoError } from '../domain/errors/usuario-inativo.error';
import { UsuarioAutenticado } from '../domain/usuario-autenticavel';
import { LocalStrategy } from './local.strategy';

describe('LocalStrategy', () => {
  const executar = jest.fn();
  const validarCredenciais = {
    executar,
  } as unknown as ValidarCredenciais;
  const strategy = new LocalStrategy(validarCredenciais);
  const req = {
    ip: '127.0.0.1',
    socket: { remoteAddress: '127.0.0.1' },
    headers: { 'user-agent': 'jest' },
  } as unknown as Request;

  const usuario: UsuarioAutenticado = {
    id: 1,
    email: 'user@ueg.br',
    nome: 'Usuario',
    ativo: true,
    exigeAlteracaoSenha: false,
  };

  beforeEach(() => {
    executar.mockReset();
  });

  it('delega a validação ao caso de uso e retorna o usuário autenticado', async () => {
    executar.mockResolvedValue(usuario);

    await expect(strategy.validate(req, 'user@ueg.br', '123456')).resolves.toBe(
      usuario,
    );
    expect(executar).toHaveBeenCalledWith('user@ueg.br', '123456', {
      origem: '127.0.0.1',
      userAgent: 'jest',
    });
  });

  it('rejeita credenciais não textuais sem chamar o caso de uso', async () => {
    await expect(strategy.validate(req, 123, 456)).rejects.toBeInstanceOf(
      ValidationException,
    );
    expect(executar).not.toHaveBeenCalled();
  });

  it('mapeia CredenciaisInvalidasError para AUTH_INVALID_CREDENTIALS', async () => {
    executar.mockRejectedValue(new CredenciaisInvalidasError());

    await expect(
      strategy.validate(req, 'user@ueg.br', 'senha-errada'),
    ).rejects.toMatchObject({
      message: 'E-mail/senha não confere',
      code: 'AUTH_INVALID_CREDENTIALS',
    });
  });

  it('mapeia UsuarioInativoError para a mensagem genérica', async () => {
    executar.mockRejectedValue(new UsuarioInativoError());

    await expect(
      strategy.validate(req, 'user@ueg.br', '123456'),
    ).rejects.toMatchObject({
      message: 'E-mail ou senha incorretos.',
      code: 'AUTH_INVALID_CREDENTIALS',
    });
  });

  it('propaga erros inesperados sem alteração', async () => {
    const erro = new Error('falha de banco');
    executar.mockRejectedValue(erro);

    await expect(strategy.validate(req, 'user@ueg.br', '123456')).rejects.toBe(
      erro,
    );
  });
});
