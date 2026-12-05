import { User } from '../../entities/user.entity';
import { UsersService } from '../../users.service';
import { TypeOrmAtivacaoUsuarioAdapter } from './typeorm-ativacao-usuario.adapter';

describe('TypeOrmAtivacaoUsuarioAdapter', () => {
  const activate = jest.fn();
  const usersService = {
    activate,
  } as unknown as UsersService;
  const adapter = new TypeOrmAtivacaoUsuarioAdapter(usersService);

  const usuarioId = '22222222-2222-2222-2222-222222222222';
  const atorId = '11111111-1111-1111-1111-111111111111';

  const createdAt = new Date('2026-01-01T00:00:00.000Z');
  const updatedAt = new Date('2026-01-02T00:00:00.000Z');

  const usuario = {
    id: usuarioId,
    email: 'usuario@ueg.br',
    nome: 'Usuario',
    ativo: true,
    version: 2,
    createdAt,
    updatedAt,
    deletedAt: null,
    ultimoUsuarioId: atorId,
    senha: 'hash',
    perfis: [{ id: 'perfil-1' }],
  } as unknown as User;

  beforeEach(() => {
    activate.mockReset();
  });

  it('delega ao UsersService e retorna apenas os campos públicos do usuário', async () => {
    activate.mockResolvedValue(usuario);

    await expect(adapter.ativar(usuarioId, atorId)).resolves.toEqual({
      id: usuarioId,
      email: 'usuario@ueg.br',
      nome: 'Usuario',
      ativo: true,
      version: 2,
      createdAt,
      updatedAt,
      deletedAt: null,
      ultimoUsuarioId: atorId,
    });
    expect(activate).toHaveBeenCalledWith(usuarioId, { id: atorId });
  });

  it('envia ator nulo ao UsersService quando não há usuário autenticado', async () => {
    activate.mockResolvedValue(usuario);

    await adapter.ativar(usuarioId, null);
    expect(activate).toHaveBeenCalledWith(usuarioId, null);
  });

  it('propaga erros do UsersService sem alteração', async () => {
    const erro = new Error('Usuário não encontrado');
    activate.mockRejectedValue(erro);

    await expect(adapter.ativar(usuarioId, atorId)).rejects.toBe(erro);
  });
});
