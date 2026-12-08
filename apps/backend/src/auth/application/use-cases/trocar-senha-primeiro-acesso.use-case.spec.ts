import { NovaSenhaIgualSenhaAnteriorError } from '../../domain/errors/nova-senha-igual-senha-anterior.error';
import { TrocaSenhaInicialNaoPendenteError } from '../../domain/errors/troca-senha-inicial-nao-pendente.error';
import { UsuarioNaoEncontradoError } from '../../domain/errors/usuario-nao-encontrado.error';
import {
  MENSAGEM_SENHA_TROCADA,
  TrocarSenhaPrimeiroAcesso,
} from './trocar-senha-primeiro-acesso.use-case';

describe('TrocarSenhaPrimeiroAcesso', () => {
  let useCase: TrocarSenhaPrimeiroAcesso;
  let usuarios: {
    buscaParaTrocaInicial: jest.Mock;
    trocarSenhaPrimeiroAcesso: jest.Mock;
  };
  let geradorHash: {
    gerar: jest.Mock;
    comparar: jest.Mock;
  };

  beforeEach(() => {
    usuarios = {
      buscaParaTrocaInicial: jest.fn(),
      trocarSenhaPrimeiroAcesso: jest.fn(),
    };
    geradorHash = {
      gerar: jest.fn(),
      comparar: jest.fn(),
    };
    useCase = new TrocarSenhaPrimeiroAcesso(usuarios, geradorHash);
  });

  it('lança UsuarioNaoEncontradoError quando o usuário não existe', async () => {
    usuarios.buscaParaTrocaInicial.mockResolvedValue(null);

    await expect(useCase.executar(1, 'NovaSenha123!')).rejects.toBeInstanceOf(
      UsuarioNaoEncontradoError,
    );
    expect(geradorHash.comparar).not.toHaveBeenCalled();
    expect(usuarios.trocarSenhaPrimeiroAcesso).not.toHaveBeenCalled();
  });

  it('lança TrocaSenhaInicialNaoPendenteError quando a troca não está pendente', async () => {
    usuarios.buscaParaTrocaInicial.mockResolvedValue({
      id: 1,
      exigeTrocaSenha: false,
      senhaHash: 'hash-atual',
    });

    await expect(useCase.executar(1, 'NovaSenha123!')).rejects.toBeInstanceOf(
      TrocaSenhaInicialNaoPendenteError,
    );
    expect(geradorHash.comparar).not.toHaveBeenCalled();
    expect(usuarios.trocarSenhaPrimeiroAcesso).not.toHaveBeenCalled();
  });

  it('lança NovaSenhaIgualSenhaAnteriorError quando a nova senha repete a atual', async () => {
    usuarios.buscaParaTrocaInicial.mockResolvedValue({
      id: 1,
      exigeTrocaSenha: true,
      senhaHash: 'hash-atual',
    });
    geradorHash.comparar.mockResolvedValue(true);

    await expect(useCase.executar(1, 'SenhaAtual123!')).rejects.toBeInstanceOf(
      NovaSenhaIgualSenhaAnteriorError,
    );
    expect(geradorHash.gerar).not.toHaveBeenCalled();
    expect(usuarios.trocarSenhaPrimeiroAcesso).not.toHaveBeenCalled();
  });

  it('gera o hash, troca a senha e retorna a mensagem de sucesso', async () => {
    usuarios.buscaParaTrocaInicial.mockResolvedValue({
      id: 1,
      exigeTrocaSenha: true,
      senhaHash: 'hash-atual',
    });
    geradorHash.comparar.mockResolvedValue(false);
    geradorHash.gerar.mockResolvedValue('hash-novo');
    usuarios.trocarSenhaPrimeiroAcesso.mockResolvedValue(true);

    await expect(useCase.executar(1, 'NovaSenha123!')).resolves.toEqual({
      message: MENSAGEM_SENHA_TROCADA,
    });
    expect(geradorHash.comparar).toHaveBeenCalledWith(
      'NovaSenha123!',
      'hash-atual',
    );
    expect(geradorHash.gerar).toHaveBeenCalledWith('NovaSenha123!');
    expect(usuarios.trocarSenhaPrimeiroAcesso).toHaveBeenCalledWith(
      1,
      'hash-novo',
    );
  });

  it('lança TrocaSenhaInicialNaoPendenteError quando a atualização não afeta nenhum usuário', async () => {
    usuarios.buscaParaTrocaInicial.mockResolvedValue({
      id: 1,
      exigeTrocaSenha: true,
      senhaHash: 'hash-atual',
    });
    geradorHash.comparar.mockResolvedValue(false);
    geradorHash.gerar.mockResolvedValue('hash-novo');
    usuarios.trocarSenhaPrimeiroAcesso.mockResolvedValue(false);

    await expect(useCase.executar(1, 'NovaSenha123!')).rejects.toBeInstanceOf(
      TrocaSenhaInicialNaoPendenteError,
    );
  });
});
