import { UsuarioAdministracaoError } from '../../domain/errors/usuario-administracao.error';
import { UsuarioDomainError } from '../../domain/errors/usuario-domain.errors';
import type { UsuarioAdministracaoRepositorioPort } from '../ports/usuario-administracao-repositorio.port';
import {
  MENSAGEM_SENHA_TEMPORARIA,
  RedefinirSenhaAdministrativa,
} from './redefinir-senha-administrativa.use-case';

describe('RedefinirSenhaAdministrativa', () => {
  let useCase: RedefinirSenhaAdministrativa;
  let repositorio: {
    buscarPorIdComSenha: jest.Mock;
    redefinirSenhaTemporaria: jest.Mock;
    obterPerfil: jest.Mock;
  };
  let geradorHash: {
    gerar: jest.Mock;
    comparar: jest.Mock;
  };
  let auditoria: { registrar: jest.Mock };
  let cache: { invalidarUsuario: jest.Mock };

  const senha = 'Temporaria@123';

  beforeEach(() => {
    repositorio = {
      buscarPorIdComSenha: jest.fn().mockResolvedValue({
        id: 42,
        email: 'ana@exemplo.com',
        senhaHash: 'hash-atual',
      }),
      redefinirSenhaTemporaria: jest.fn().mockResolvedValue(undefined),
      obterPerfil: jest.fn().mockResolvedValue(2),
    };
    geradorHash = {
      gerar: jest.fn().mockResolvedValue('hash-temporario'),
      comparar: jest.fn().mockResolvedValue(false),
    };
    auditoria = { registrar: jest.fn().mockResolvedValue(undefined) };
    cache = { invalidarUsuario: jest.fn() };
    useCase = new RedefinirSenhaAdministrativa(
      repositorio as unknown as UsuarioAdministracaoRepositorioPort,
      geradorHash,
      auditoria,
      cache,
    );
  });

  it('exige ator Administrador', async () => {
    repositorio.obterPerfil.mockResolvedValue(1);

    await expect(
      useCase.executar(42, senha, senha, 7),
    ).rejects.toMatchObject({ codigo: 'ADMINISTRADOR_OBRIGATORIO' });
    expect(repositorio.buscarPorIdComSenha).not.toHaveBeenCalled();
  });

  it('rejeita confirmação divergente', async () => {
    await expect(
      useCase.executar(42, senha, 'OutraSenha@123', 7),
    ).rejects.toMatchObject({ codigo: 'SENHAS_NAO_COINCIDEM' });
  });

  it('rejeita senha fraca', async () => {
    await expect(
      useCase.executar(42, 'fraca', 'fraca', 7),
    ).rejects.toBeInstanceOf(UsuarioDomainError);
    expect(repositorio.buscarPorIdComSenha).not.toHaveBeenCalled();
  });

  it('rejeita usuário inexistente', async () => {
    repositorio.buscarPorIdComSenha.mockResolvedValue(null);

    await expect(
      useCase.executar(42, senha, senha, 7),
    ).rejects.toMatchObject({ codigo: 'USUARIO_NAO_ENCONTRADO' });
  });

  it('rejeita senha igual à atual', async () => {
    geradorHash.comparar.mockResolvedValue(true);

    await expect(
      useCase.executar(42, senha, senha, 7),
    ).rejects.toBeInstanceOf(UsuarioAdministracaoError);
    expect(repositorio.redefinirSenhaTemporaria).not.toHaveBeenCalled();
  });

  it('grava a senha temporária, audita e invalida o cache', async () => {
    await expect(
      useCase.executar(42, senha, senha, 7),
    ).resolves.toEqual({ message: MENSAGEM_SENHA_TEMPORARIA });

    expect(geradorHash.gerar).toHaveBeenCalledWith(senha);
    expect(repositorio.redefinirSenhaTemporaria).toHaveBeenCalledWith(
      42,
      'hash-temporario',
    );
    expect(auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        usuarioResponsavelId: 7,
        entidadeId: 42,
        campo: 'senha',
      }),
    );
    expect(cache.invalidarUsuario).toHaveBeenCalledWith(42);
  });
});
