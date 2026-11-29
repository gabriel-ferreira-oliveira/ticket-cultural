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

  const user: AuthenticatedUser = {
    id: 'usuario-1',
    email: 'usuario@ueg.br',
    nome: 'Usuario',
  };

  const entity = { id: 'registro-1', nome: 'Teste' };
  const page = { items: [entity], total: 1, page: 1, limit: 10 };

  beforeEach(() => {
    leitura = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      getMeta: jest.fn(),
      getFilterMeta: jest.fn(),
      getFormMeta: jest.fn(),
    };
    useCase = new ConsultarCrud(leitura);
  });

  it('delega listagem e consulta à porta', async () => {
    leitura.findAll.mockResolvedValue(page);
    leitura.findOne.mockResolvedValue(entity);

    await expect(useCase.findAll({ page: 1 }, user)).resolves.toBe(page);
    await expect(useCase.findOne('registro-1', user)).resolves.toBe(entity);
    expect(leitura.findAll).toHaveBeenCalledWith({ page: 1 }, user);
    expect(leitura.findOne).toHaveBeenCalledWith('registro-1', user);
  });

  it('delega metadados à porta', async () => {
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

  it('propaga erros da porta sem alteração', async () => {
    const erro = new Error('falha de banco');
    leitura.findAll.mockRejectedValue(erro);

    await expect(useCase.findAll({}, user)).rejects.toBe(erro);
  });
});
