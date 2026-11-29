import { BaseEntity } from '../../base.entity';
import { AuthenticatedUser } from '../../crud.types';
import { ConsultarCrud } from './consultar-crud.use-case';

class TestEntity extends BaseEntity {
  nome!: string;
}

describe('ConsultarCrud', () => {
  let useCase: ConsultarCrud<TestEntity>;
  let leitura: {
    findAll: jest.Mock;
    findOne: jest.Mock;
    getMeta: jest.Mock;
    getFilterMeta: jest.Mock;
    getFormMeta: jest.Mock;
  };
  let registro: {
    buscarPorId: jest.Mock;
  };
  let lista: {
    listar: jest.Mock;
  };
  let permissoes: {
    obterRoles: jest.Mock;
  };
  let mascara: {
    apply: jest.Mock;
    applyMany: jest.Mock;
  };

  const user: AuthenticatedUser = {
    id: 'usuario-1',
    email: 'usuario@ueg.br',
    nome: 'Usuario',
  };

  const entity = { id: 'registro-1', nome: 'Teste', deletedAt: null };
  const config = { entity: TestEntity };

  beforeEach(() => {
    leitura = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      getMeta: jest.fn(),
      getFilterMeta: jest.fn(),
      getFormMeta: jest.fn(),
    };
    registro = {
      buscarPorId: jest.fn(),
    };
    lista = {
      listar: jest.fn(),
    };
    permissoes = {
      obterRoles: jest.fn(),
    };
    mascara = {
      apply: jest.fn().mockImplementation((value: TestEntity) => value),
      applyMany: jest.fn().mockImplementation((values: TestEntity[]) => values),
    };
    useCase = new ConsultarCrud<TestEntity>(
      leitura,
      registro,
      lista,
      permissoes,
      mascara,
      config,
    );
  });

  it('lista com roles, parsing e máscara no caso de uso', async () => {
    const roles = new Set(['users:read']);
    const mascarado = { ...entity, nome: '********' };
    permissoes.obterRoles.mockResolvedValue(roles);
    lista.listar.mockResolvedValue({ items: [entity], total: 1 });
    mascara.applyMany.mockReturnValue([mascarado]);

    await expect(useCase.findAll({ page: 2, limit: 5 }, user)).resolves.toEqual(
      {
        items: [mascarado],
        total: 1,
        page: 2,
        limit: 5,
      },
    );
    expect(permissoes.obterRoles).toHaveBeenCalledWith('usuario-1');
    expect(lista.listar).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2, limit: 5 }),
    );
    expect(mascara.applyMany).toHaveBeenCalledWith([entity], roles);
  });

  it('lista com roles vazias quando não há usuário autenticado', async () => {
    lista.listar.mockResolvedValue({ items: [entity], total: 1 });

    await expect(useCase.findAll({}, null)).resolves.toEqual({
      items: [entity],
      total: 1,
      page: 1,
      limit: 10,
    });
    expect(permissoes.obterRoles).not.toHaveBeenCalled();
    expect(mascara.applyMany).toHaveBeenCalledWith([entity], expect.any(Set));
  });

  it('delega metadados à porta de leitura', async () => {
    const meta = { resource: 'tests' };
    const filters = { resource: 'tests', fields: [] };
    const form = {
      createForm: { mode: 'create', fields: [] },
      updateForm: { mode: 'update', fields: [] },
    };
    leitura.getMeta.mockResolvedValue(meta);
    leitura.getFilterMeta.mockResolvedValue(filters);
    leitura.getFormMeta.mockResolvedValue(form);

    await expect(useCase.getMeta(user)).resolves.toBe(meta);
    await expect(useCase.getFilterMeta(user)).resolves.toBe(filters);
    await expect(useCase.getFormMeta(user)).resolves.toBe(form);
    expect(leitura.getMeta).toHaveBeenCalledWith(user);
    expect(leitura.getFilterMeta).toHaveBeenCalledWith(user);
    expect(leitura.getFormMeta).toHaveBeenCalledWith(user);
  });

  it('busca o registro por id, aplica roles e máscara', async () => {
    const roles = new Set(['global:dados-sensiveis']);
    const mascarado = { ...entity, nome: '********' };
    registro.buscarPorId.mockResolvedValue(entity);
    permissoes.obterRoles.mockResolvedValue(roles);
    mascara.apply.mockReturnValue(mascarado);

    await expect(useCase.findOne('registro-1', user)).resolves.toBe(mascarado);
    expect(registro.buscarPorId).toHaveBeenCalledWith('registro-1');
    expect(permissoes.obterRoles).toHaveBeenCalledWith('usuario-1');
    expect(mascara.apply).toHaveBeenCalledWith(entity, roles);
  });

  it('usa conjunto vazio de roles quando não há usuário autenticado', async () => {
    registro.buscarPorId.mockResolvedValue(entity);

    await expect(useCase.findOne('registro-1', null)).resolves.toBe(entity);
    expect(permissoes.obterRoles).not.toHaveBeenCalled();
    expect(mascara.apply).toHaveBeenCalledWith(entity, expect.any(Set));
  });

  it('lança RESOURCE_NOT_FOUND quando o registro não existe', async () => {
    registro.buscarPorId.mockResolvedValue(null);

    await expect(useCase.findOne('registro-1', user)).rejects.toMatchObject({
      code: 'RESOURCE_NOT_FOUND',
      message: 'Registro não encontrado',
    });
    expect(mascara.apply).not.toHaveBeenCalled();
  });

  it('lança RESOURCE_NOT_FOUND quando o registro está soft-deleted', async () => {
    registro.buscarPorId.mockResolvedValue({
      ...entity,
      deletedAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    await expect(useCase.findOne('registro-1', user)).rejects.toMatchObject({
      code: 'RESOURCE_NOT_FOUND',
    });
    expect(mascara.apply).not.toHaveBeenCalled();
  });

  it('propaga erros do repositório sem alteração', async () => {
    const erro = new Error('falha de banco');
    registro.buscarPorId.mockRejectedValue(erro);

    await expect(useCase.findOne('registro-1', user)).rejects.toBe(erro);
  });
});
