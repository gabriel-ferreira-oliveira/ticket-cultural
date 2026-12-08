import { DataSource } from 'typeorm';
import { UsuarioOrmEntity } from '../../../users/infrastructure/persistence/entities/usuario.orm-entity';
import { TypeOrmUsuarioAdministrativoAdapter } from './typeorm-usuario-administrativo.adapter';

describe('TypeOrmUsuarioAdministrativoAdapter', () => {
  const findOne = jest.fn();
  const getRepository = jest.fn().mockReturnValue({ findOne });
  const dataSource = {
    getRepository,
  } as unknown as DataSource;
  const adapter = new TypeOrmUsuarioAdministrativoAdapter(dataSource);

  beforeEach(() => {
    findOne.mockReset();
  });

  it('busca o usuário pelo ID numérico e retorna somente ID e e-mail', async () => {
    findOne.mockResolvedValue({ id: 42, email: 'usuario@ueg.br' });

    await expect(adapter.buscarPorId(42)).resolves.toEqual({
      id: 42,
      email: 'usuario@ueg.br',
    });
    expect(findOne.mock.calls).toEqual([[{ where: { id: 42 } }]]);
  });

  it('retorna not found quando não existe usuário com esse ID', async () => {
    findOne.mockResolvedValue(null);

    await expect(adapter.buscarPorId(42)).rejects.toThrow(
      'Usuário não encontrado',
    );
  });

  it('consulta o repositório da entidade Usuario nova', async () => {
    findOne.mockResolvedValue({ id: 42, email: 'usuario@ueg.br' });
    await adapter.buscarPorId(42);
    expect(getRepository).toHaveBeenCalledWith(UsuarioOrmEntity);
  });
});
