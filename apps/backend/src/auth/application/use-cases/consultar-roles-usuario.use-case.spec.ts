import { ConsultarRolesUsuario } from './consultar-roles-usuario.use-case';

describe('ConsultarRolesUsuario', () => {
  let useCase: ConsultarRolesUsuario;
  let permissoes: {
    obterRolesEfetivas: jest.Mock;
  };

  beforeEach(() => {
    permissoes = {
      obterRolesEfetivas: jest.fn(),
    };
    useCase = new ConsultarRolesUsuario(permissoes);
  });

  it('retorna as roles efetivas ordenadas', async () => {
    permissoes.obterRolesEfetivas.mockResolvedValue(
      new Set(['users:read', 'categorias:read', 'perfis:read']),
    );

    await expect(useCase.executar('usuario-1')).resolves.toEqual({
      roles: ['categorias:read', 'perfis:read', 'users:read'],
    });
    expect(permissoes.obterRolesEfetivas).toHaveBeenCalledWith('usuario-1');
  });

  it('retorna lista vazia quando o usuário não possui roles', async () => {
    permissoes.obterRolesEfetivas.mockResolvedValue(new Set<string>());

    await expect(useCase.executar('usuario-1')).resolves.toEqual({
      roles: [],
    });
  });

  it('propaga erros da porta sem alteração', async () => {
    const erro = new Error('falha de banco');
    permissoes.obterRolesEfetivas.mockRejectedValue(erro);

    await expect(useCase.executar('usuario-1')).rejects.toBe(erro);
  });
});
