import { CodigoRecuperacaoExpiradoError } from '../../domain/errors/codigo-recuperacao-expirado.error';
import { CodigoRecuperacaoInvalidoError } from '../../domain/errors/codigo-recuperacao-invalido.error';
import { CodigoRecuperacaoTentativasExcedidasError } from '../../domain/errors/codigo-recuperacao-tentativas-excedidas.error';
import { ValidarCodigoRecuperacao } from './validar-codigo-recuperacao.use-case';

describe('ValidarCodigoRecuperacao', () => {
  let useCase: ValidarCodigoRecuperacao;
  let usuarios: {
    buscarPorEmail: jest.Mock;
    buscarPorEmailComSenha: jest.Mock;
    atualizarSenha: jest.Mock;
  };
  let recuperacao: {
    invalidarAtivos: jest.Mock;
    criar: jest.Mock;
    buscarAtivo: jest.Mock;
    incrementarTentativas: jest.Mock;
    marcarUsado: jest.Mock;
  };
  let geradorHash: {
    gerar: jest.Mock;
    comparar: jest.Mock;
  };

  const usuario = {
    id: 1,
    email: 'usuario@ueg.br',
    senhaHash: 'hash-atual',
  };
  const codigo = {
    id: 'codigo-1',
    usuarioId: 1,
    codigoHash: 'hash-codigo',
    expiraEm: new Date(Date.now() + 300_000),
    tentativas: 0,
    usadoEm: null,
  };

  beforeEach(() => {
    usuarios = {
      buscarPorEmail: jest.fn(),
      buscarPorEmailComSenha: jest.fn().mockResolvedValue(usuario),
      atualizarSenha: jest.fn(),
    };
    recuperacao = {
      invalidarAtivos: jest.fn(),
      criar: jest.fn(),
      buscarAtivo: jest.fn().mockResolvedValue(codigo),
      incrementarTentativas: jest.fn().mockResolvedValue(1),
      marcarUsado: jest.fn(),
    };
    geradorHash = {
      gerar: jest.fn(),
      comparar: jest.fn().mockResolvedValue(true),
    };
    useCase = new ValidarCodigoRecuperacao(
      usuarios,
      recuperacao,
      geradorHash,
    );
  });

  it('rejeita usuário inexistente', async () => {
    usuarios.buscarPorEmailComSenha.mockResolvedValue(null);

    await expect(
      useCase.executar('nao@ueg.br', '123456'),
    ).rejects.toBeInstanceOf(CodigoRecuperacaoInvalidoError);
  });

  it('rejeita quando não há código ativo', async () => {
    recuperacao.buscarAtivo.mockResolvedValue(null);

    await expect(
      useCase.executar('usuario@ueg.br', '123456'),
    ).rejects.toBeInstanceOf(CodigoRecuperacaoInvalidoError);
  });

  it('rejeita código expirado', async () => {
    recuperacao.buscarAtivo.mockResolvedValue({
      ...codigo,
      expiraEm: new Date(Date.now() - 1),
    });

    await expect(
      useCase.executar('usuario@ueg.br', '123456'),
    ).rejects.toBeInstanceOf(CodigoRecuperacaoExpiradoError);
  });

  it('rejeita quando as tentativas já se esgotaram', async () => {
    recuperacao.buscarAtivo.mockResolvedValue({ ...codigo, tentativas: 5 });

    await expect(
      useCase.executar('usuario@ueg.br', '123456'),
    ).rejects.toBeInstanceOf(CodigoRecuperacaoTentativasExcedidasError);
  });

  it('incrementa tentativas e rejeita código incorreto', async () => {
    geradorHash.comparar.mockResolvedValue(false);

    await expect(
      useCase.executar('usuario@ueg.br', '000000'),
    ).rejects.toBeInstanceOf(CodigoRecuperacaoInvalidoError);
    expect(recuperacao.incrementarTentativas).toHaveBeenCalledWith('codigo-1');
  });

  it('invalida o código na quinta tentativa incorreta', async () => {
    geradorHash.comparar.mockResolvedValue(false);
    recuperacao.incrementarTentativas.mockResolvedValue(5);

    await expect(
      useCase.executar('usuario@ueg.br', '000000'),
    ).rejects.toBeInstanceOf(CodigoRecuperacaoTentativasExcedidasError);
  });

  it('retorna usuário e código quando o código confere', async () => {
    await expect(
      useCase.executar('usuario@ueg.br', '123456'),
    ).resolves.toEqual({ usuario, codigo });
  });
});
