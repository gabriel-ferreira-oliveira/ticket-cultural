import { Usuario } from '../../domain/entities/usuario.domain';
import { UsuarioDomainError } from '../../domain/errors/usuario-domain.errors';
import type { GeradorHashSenhaPort } from '../../../auth/application/ports/gerador-hash-senha.port';
import type {
  LogAuditoriaPort,
  RegistroDeAuditoria,
} from '../../../auditoria/application/ports/log-auditoria.port';
import type { CadastrarUsuarioInput } from '../dto/cadastrar-usuario.input';
import type { UsuarioRepositoryPort } from '../ports/usuario-repository.port';
import { CadastrarUsuarioUseCase } from './cadastrar-usuario.use-case';

describe('CadastrarUsuarioUseCase', () => {
  let repositorio: jest.Mocked<UsuarioRepositoryPort>;
  let geradorHash: jest.Mocked<GeradorHashSenhaPort>;
  let logAuditoria: jest.Mocked<LogAuditoriaPort>;
  let casoDeUso: CadastrarUsuarioUseCase;

  const dadosCadastro: CadastrarUsuarioInput = {
    nomeCompleto: 'Ana da Silva',
    email: ' ANA@EXEMPLO.COM ',
    cpf: '529.982.247-25',
    dataNascimento: new Date('1990-04-12T12:00:00.000Z'),
    telefone: '(62) 99999-1234',
    cep: '74000-000',
    endereco: 'Rua das Flores, 123',
    bairro: 'Centro',
    senha: 'SenhaForte@123',
    perfil: 1,
  };

  beforeEach(() => {
    repositorio = {
      emailExiste: jest.fn<Promise<boolean>, [string]>(),
      cpfExiste: jest.fn<Promise<boolean>, [string]>(),
      telefoneExiste: jest.fn<Promise<boolean>, [string]>(),
      salvar: jest.fn<Promise<Usuario>, [Usuario, string]>(),
    };
    geradorHash = {
      gerar: jest.fn<Promise<string>, [string]>(),
      comparar: jest.fn<Promise<boolean>, [string, string]>(),
    };
    logAuditoria = {
      registrar: jest.fn<Promise<void>, [RegistroDeAuditoria]>(),
    };

    repositorio.emailExiste.mockResolvedValue(false);
    repositorio.cpfExiste.mockResolvedValue(false);
    repositorio.telefoneExiste.mockResolvedValue(false);
    repositorio.salvar.mockImplementation((usuario) => {
      usuario.atribuirIdGerado(42);
      return Promise.resolve(usuario);
    });
    geradorHash.gerar.mockResolvedValue('hash-interno');
    logAuditoria.registrar.mockResolvedValue(undefined);

    casoDeUso = new CadastrarUsuarioUseCase(
      repositorio,
      geradorHash,
      logAuditoria,
    );
  });

  it('normaliza os dados, gera o hash, salva e registra auditoria', async () => {
    const resultado = await casoDeUso.executar(dadosCadastro, 7);

    expect(repositorio.emailExiste.mock.calls).toEqual([['ana@exemplo.com']]);
    expect(repositorio.cpfExiste.mock.calls).toEqual([['52998224725']]);
    expect(repositorio.telefoneExiste.mock.calls).toEqual([['62999991234']]);
    expect(geradorHash.gerar.mock.calls).toEqual([['SenhaForte@123']]);

    const usuarioSalvo = repositorio.salvar.mock.calls[0]?.[0];
    expect(usuarioSalvo).toBeInstanceOf(Usuario);
    expect(usuarioSalvo?.obterEmail()).toBe('ana@exemplo.com');
    expect(usuarioSalvo?.obterCpf()).toBe('52998224725');
    expect(usuarioSalvo?.obterTelefone()).toBe('62999991234');
    expect(usuarioSalvo?.exigeTrocaDeSenha()).toBe(true);
    expect(repositorio.salvar.mock.calls).toEqual([
      [usuarioSalvo, 'hash-interno'],
    ]);

    expect(logAuditoria.registrar.mock.calls).toEqual([
      [
        {
          usuarioResponsavelId: 7,
          entidade: 'USUARIO',
          entidadeId: 42,
          acao: 'CREATE',
          campo: 'perfil',
          valorNovo: '1',
        },
      ],
    ]);
    expect(resultado).toEqual({
      id: 42,
      nomeCompleto: 'Ana da Silva',
      email: 'ana@exemplo.com',
      telefone: '62999991234',
      perfil: 1,
      ativo: true,
    });
    expect(resultado).not.toHaveProperty('senhaHash');
  });

  it('rejeita e-mail duplicado antes de gerar hash ou salvar', async () => {
    repositorio.emailExiste.mockResolvedValue(true);

    await expect(casoDeUso.executar(dadosCadastro, 7)).rejects.toMatchObject({
      codigo: 'EMAIL_DUPLICADO',
    });

    expect(geradorHash.gerar.mock.calls).toHaveLength(0);
    expect(repositorio.salvar.mock.calls).toHaveLength(0);
    expect(logAuditoria.registrar.mock.calls).toHaveLength(0);
  });

  it('rejeita CPF duplicado antes de gerar hash ou salvar', async () => {
    repositorio.cpfExiste.mockResolvedValue(true);

    await expect(casoDeUso.executar(dadosCadastro, 7)).rejects.toMatchObject({
      codigo: 'CPF_DUPLICADO',
    });

    expect(geradorHash.gerar.mock.calls).toHaveLength(0);
    expect(repositorio.salvar.mock.calls).toHaveLength(0);
    expect(logAuditoria.registrar.mock.calls).toHaveLength(0);
  });

  it('rejeita telefone duplicado antes de gerar hash ou salvar', async () => {
    repositorio.telefoneExiste.mockResolvedValue(true);

    await expect(casoDeUso.executar(dadosCadastro, 7)).rejects.toMatchObject({
      codigo: 'TELEFONE_DUPLICADO',
    });

    expect(geradorHash.gerar.mock.calls).toHaveLength(0);
    expect(repositorio.salvar.mock.calls).toHaveLength(0);
    expect(logAuditoria.registrar.mock.calls).toHaveLength(0);
  });

  it('rejeita senha fraca antes de consultar o repositório', async () => {
    const dadosComSenhaFraca = { ...dadosCadastro, senha: 'fraca' };

    await expect(
      casoDeUso.executar(dadosComSenhaFraca, 7),
    ).rejects.toMatchObject({
      name: UsuarioDomainError.name,
      codigo: 'SENHA_FRACA',
    });

    expect(repositorio.emailExiste.mock.calls).toHaveLength(0);
    expect(geradorHash.gerar.mock.calls).toHaveLength(0);
  });

  it('não audita se o usuário salvo não tiver recebido ID', async () => {
    repositorio.salvar.mockImplementation(() =>
      Promise.resolve(
        new Usuario({
          id: null,
          nomeCompleto: 'Ana da Silva',
          email: 'ana@exemplo.com',
          cpf: '52998224725',
          dataNascimento: dadosCadastro.dataNascimento,
          telefone: '62999991234',
          cep: '74000000',
          endereco: 'Rua das Flores, 123',
          bairro: 'Centro',
          perfil: 1,
          ativo: true,
          exigeTrocaSenha: false,
        }),
      ),
    );

    await expect(casoDeUso.executar(dadosCadastro, 7)).rejects.toMatchObject({
      codigo: 'ID_INVALIDO',
    });
    expect(logAuditoria.registrar.mock.calls).toHaveLength(0);
  });
});
