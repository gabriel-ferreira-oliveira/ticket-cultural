import { ConsultarUsuariosUseCase } from './consultar-usuarios.use-case';
import type { UsuarioAdministracaoRepositorioPort } from '../ports/usuario-administracao-repositorio.port';

describe('ConsultarUsuariosUseCase', () => {
  it('solicita CPF na listagem apenas para administrador', async () => {
    const obterPerfil = jest
      .fn()
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1);
    const listar = jest
      .fn()
      .mockResolvedValue({ dados: [], total: 0, pagina: 1, limite: 5 });
    const repo = {
      obterPerfil,
      listar,
    } as unknown as UsuarioAdministracaoRepositorioPort;
    const caso = new ConsultarUsuariosUseCase(repo);
    const consulta = { pagina: 1, limite: 5 };
    await caso.listar(consulta, 1);
    await caso.listar(consulta, 2);
    expect(listar.mock.calls).toEqual([
      [{ ...consulta, incluirCpf: true }],
      [{ ...consulta, incluirCpf: false }],
    ]);
  });

  it('verifica duplicidade sem permitir funcionário consultar outra conta', async () => {
    const obterPerfil = jest.fn().mockResolvedValue(1);
    const emailExisteEmOutroUsuario = jest.fn().mockResolvedValue(true);
    const repo = {
      obterPerfil,
      emailExisteEmOutroUsuario,
    } as unknown as UsuarioAdministracaoRepositorioPort;
    const caso = new ConsultarUsuariosUseCase(repo);
    await expect(
      caso.verificarDuplicidade('email', ' ANA@EXEMPLO.COM ', 2, 2),
    ).resolves.toBe(true);
    expect(emailExisteEmOutroUsuario.mock.calls).toEqual([
      ['ana@exemplo.com', 2],
    ]);
    await expect(
      caso.verificarDuplicidade('email', 'ana@exemplo.com', 2, 3),
    ).rejects.toMatchObject({ codigo: 'ADMINISTRADOR_OBRIGATORIO' });
  });
});
