import { IsNull, Repository } from 'typeorm';
import { Funcionalidade } from '../../entities/funcionalidade.entity';
import { TypeOrmCatalogoRolesAdapter } from './typeorm-catalogo-roles.adapter';

describe('TypeOrmCatalogoRolesAdapter', () => {
  const find = jest.fn();
  const funcRepo = {
    find,
  } as unknown as Repository<Funcionalidade>;
  const adapter = new TypeOrmCatalogoRolesAdapter(funcRepo);

  beforeEach(() => {
    find.mockReset();
  });

  it('busca funcionalidades ativas e retorna ações ativas ordenadas com a role montada', async () => {
    find.mockResolvedValue([
      {
        id: 'f-users',
        nome: 'users',
        deletedAt: null,
        acoes: [
          {
            id: 'a-users-read',
            acao: 'read',
            deletedAt: null,
          },
          {
            id: 'a-users-delete',
            acao: 'delete',
            deletedAt: new Date('2026-01-01T00:00:00.000Z'),
          },
        ],
      },
      {
        id: 'f-perfis',
        nome: 'perfis',
        deletedAt: null,
        acoes: [
          {
            id: 'a-perfis-read',
            acao: 'read',
            deletedAt: null,
          },
          {
            id: 'a-perfis-create',
            acao: 'create',
            deletedAt: null,
          },
        ],
      },
    ]);

    await expect(adapter.listar()).resolves.toEqual([
      {
        id: 'f-perfis',
        nome: 'perfis',
        acoes: [
          { id: 'a-perfis-create', acao: 'create', role: 'perfis:create' },
          { id: 'a-perfis-read', acao: 'read', role: 'perfis:read' },
        ],
      },
      {
        id: 'f-users',
        nome: 'users',
        acoes: [{ id: 'a-users-read', acao: 'read', role: 'users:read' }],
      },
    ]);
    expect(find).toHaveBeenCalledWith({
      where: { deletedAt: IsNull() },
      relations: ['acoes'],
      order: { nome: 'ASC' },
    });
  });

  it('retorna lista vazia quando não há funcionalidades ativas', async () => {
    find.mockResolvedValue([]);

    await expect(adapter.listar()).resolves.toEqual([]);
  });

  it('propaga erros do repositório sem alteração', async () => {
    const erro = new Error('falha de banco');
    find.mockRejectedValue(erro);

    await expect(adapter.listar()).rejects.toBe(erro);
  });
});
