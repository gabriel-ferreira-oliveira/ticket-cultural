import { BaseEntity } from '../../base.entity';
import { AuthenticatedUser } from '../../crud.types';
import { ExecutarEscritaCrud } from './executar-escrita-crud.use-case';

class TestEntity extends BaseEntity {
  nome!: string;
}

interface CreateTestDto {
  nome: string;
}

interface UpdateTestDto {
  nome?: string;
  version: number;
}

describe('ExecutarEscritaCrud', () => {
  let useCase: ExecutarEscritaCrud<TestEntity, CreateTestDto, UpdateTestDto>;
  let escrita: {
    create: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };

  const user: AuthenticatedUser = {
    id: 'usuario-1',
    email: 'usuario@ueg.br',
    nome: 'Usuario',
  };

  const entity = { id: 'registro-1', nome: 'Teste' };
  const createDto: CreateTestDto = { nome: 'Teste' };
  const updateDto: UpdateTestDto = { nome: 'Novo', version: 1 };

  beforeEach(() => {
    escrita = {
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };
    useCase = new ExecutarEscritaCrud<TestEntity, CreateTestDto, UpdateTestDto>(
      escrita,
    );
  });

  it('delega criação e atualização à porta', async () => {
    escrita.create.mockResolvedValue(entity);
    escrita.update.mockResolvedValue(entity);

    await expect(useCase.create(createDto, user)).resolves.toBe(entity);
    await expect(useCase.update('registro-1', updateDto, user)).resolves.toBe(
      entity,
    );
    expect(escrita.create).toHaveBeenCalledWith(createDto, user);
    expect(escrita.update).toHaveBeenCalledWith('registro-1', updateDto, user);
  });

  it('delega remoção à porta', async () => {
    escrita.remove.mockResolvedValue(undefined);

    await useCase.remove('registro-1', 2, user);
    expect(escrita.remove).toHaveBeenCalledWith('registro-1', 2, user);
  });

  it('propaga erros da porta sem alteração', async () => {
    const erro = new Error('falha de banco');
    escrita.create.mockRejectedValue(erro);

    await expect(useCase.create(createDto, user)).rejects.toBe(erro);
  });
});
