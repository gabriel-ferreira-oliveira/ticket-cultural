import { NovaSenhaIgualSenhaAnteriorError } from '../../domain/errors/nova-senha-igual-senha-anterior.error';
import { SenhaFracaError } from '../../domain/errors/senha-fraca.error';
import { SenhasNaoCoincidemError } from '../../domain/errors/senhas-nao-coincidem.error';
import {
  MENSAGEM_SENHA_REDEFINIDA,
  RedefinirSenha,
} from './redefinir-senha.use-case';
import type { ValidarCodigoRecuperacao } from './validar-codigo-recuperacao.use-case';

describe('RedefinirSenha', () => {
  let useCase: RedefinirSenha;
  let recuperacao: {
    invalidarAtivos: jest.Mock;
    criar: jest.Mock;
    buscarAtivo: jest.Mock;
    incrementarTentativas: jest.Mock;
    marcarUsado: jest.Mock;
  };
  let usuarios: {
    buscarPorEmail: jest.Mock;
    buscarPorEmailComSenha: jest.Mock;
    atualizarSenha: jest.Mock;
  };
  let validarCodigo: { executar: jest.Mock };
  let geradorHash: {
    gerar: jest.Mock;
    comparar: jest.Mock;
  };

  const senhaForte = 'NovaSenha@123';

  beforeEach(() => {
    recuperacao = {
      invalidarAtivos: jest.fn().mockResolvedValue(undefined),
      criar: jest.fn(),
      buscarAtivo: jest.fn(),
      incrementarTentativas: jest.fn(),
      marcarUsado: jest.fn().mockResolvedValue(undefined),
    };
    usuarios = {
      buscarPorEmail: jest.fn(),
      buscarPorEmailComSenha: jest.fn(),
      atualizarSenha: jest.fn().mockResolvedValue(undefined),
    };
    validarCodigo = {
      executar: jest.fn().mockResolvedValue({
        usuario: {
          id: 1,
          email: 'usuario@ueg.br',
          senhaHash: 'hash-atual',
        },
        codigo: {
          id: 'codigo-1',
          usuarioId: 1,
          codigoHash: 'hash-codigo',
          expiraEm: new Date(Date.now() + 300_000),
          tentativas: 0,
          usadoEm: null,
        },
      }),
    };
    geradorHash = {
      gerar: jest.fn().mockResolvedValue('hash-novo'),
      comparar: jest.fn().mockResolvedValue(false),
    };
    useCase = new RedefinirSenha(
      recuperacao,
      usuarios,
      validarCodigo as unknown as ValidarCodigoRecuperacao,
      geradorHash,
    );
  });

  it('lança SenhasNaoCoincidemError quando a confirmação difere', async () => {
    await expect(
      useCase.executar(
        'usuario@ueg.br',
        '123456',
        senhaForte,
        'OutraSenha@123',
      ),
    ).rejects.toBeInstanceOf(SenhasNaoCoincidemError);

    expect(validarCodigo.executar).not.toHaveBeenCalled();
  });

  it('lança SenhaFracaError quando a senha não atende à política', async () => {
    await expect(
      useCase.executar('usuario@ueg.br', '123456', 'fraca', 'fraca'),
    ).rejects.toBeInstanceOf(SenhaFracaError);

    expect(validarCodigo.executar).not.toHaveBeenCalled();
  });

  it('lança NovaSenhaIgualSenhaAnteriorError quando a nova senha repete a atual', async () => {
    geradorHash.comparar.mockResolvedValue(true);

    await expect(
      useCase.executar(
        'usuario@ueg.br',
        '123456',
        senhaForte,
        senhaForte,
      ),
    ).rejects.toBeInstanceOf(NovaSenhaIgualSenhaAnteriorError);
    expect(usuarios.atualizarSenha).not.toHaveBeenCalled();
  });

  it('atualiza a senha, consome o código e invalida os demais', async () => {
    await expect(
      useCase.executar(
        'usuario@ueg.br',
        '123456',
        senhaForte,
        senhaForte,
      ),
    ).resolves.toEqual({ message: MENSAGEM_SENHA_REDEFINIDA });

    expect(validarCodigo.executar).toHaveBeenCalledWith(
      'usuario@ueg.br',
      '123456',
    );
    expect(geradorHash.gerar).toHaveBeenCalledWith(senhaForte);
    expect(usuarios.atualizarSenha).toHaveBeenCalledWith(1, 'hash-novo');
    expect(recuperacao.marcarUsado).toHaveBeenCalledWith('codigo-1');
    expect(recuperacao.invalidarAtivos).toHaveBeenCalledWith(1);
  });

  it('propaga erro de código inválido sem atualizar a senha', async () => {
    const erro = new Error('código inválido');
    validarCodigo.executar.mockRejectedValue(erro);

    await expect(
      useCase.executar(
        'usuario@ueg.br',
        '000000',
        senhaForte,
        senhaForte,
      ),
    ).rejects.toBe(erro);
    expect(usuarios.atualizarSenha).not.toHaveBeenCalled();
    expect(recuperacao.marcarUsado).not.toHaveBeenCalled();
  });
});
