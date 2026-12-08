import { FuncionalidadeCatalogo } from '../../domain/catalogo-roles';
import { ConsultarCatalogoRoles } from './consultar-catalogo-roles.use-case';

describe('ConsultarCatalogoRoles', () => {
  let useCase: ConsultarCatalogoRoles;
  let catalogo: {
    listar: jest.Mock;
  };

  const funcionalidades: FuncionalidadeCatalogo[] = [
    {
      id: 'f-perfis',
      nome: 'perfis',
      acoes: [{ id: 'a-perfis-read', acao: 'read', role: 'perfis:read' }],
    },
  ];

  beforeEach(() => {
    catalogo = {
      listar: jest.fn(),
    };
    useCase = new ConsultarCatalogoRoles(catalogo);
  });

  it('retorna as funcionalidades embrulhadas em funcionalidades', async () => {
    catalogo.listar.mockResolvedValue(funcionalidades);

    await expect(useCase.executar()).resolves.toEqual({ funcionalidades });
    expect(catalogo.listar).toHaveBeenCalledWith();
  });

  it('propaga erros da porta sem alteração', async () => {
    const erro = new Error('falha de banco');
    catalogo.listar.mockRejectedValue(erro);

    await expect(useCase.executar()).rejects.toBe(erro);
  });
});
