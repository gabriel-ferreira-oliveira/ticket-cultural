import { UsuarioAtivado } from '../../domain/usuario-ativado';
import { AtivarUsuario } from './ativar-usuario.use-case';

describe('AtivarUsuario', () => {
  let useCase: AtivarUsuario;
  let ativacao: {
    ativar: jest.Mock;
  };

  const usuarioId = '22222222-2222-2222-2222-222222222222';
  const atorId = '11111111-1111-1111-1111-111111111111';

  const ativado: UsuarioAtivado = {
    id: usuarioId,
    email: 'usuario@ueg.br',
    nome: 'Usuario',
    ativo: true,
    version: 2,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    deletedAt: null,
    ultimoUsuarioId: atorId,
  };

  beforeEach(() => {
    ativacao = {
      ativar: jest.fn(),
    };
    useCase = new AtivarUsuario(ativacao);
  });

  it('delega a ativação à porta preservando id e ator', async () => {
    ativacao.ativar.mockResolvedValue(ativado);

    await expect(useCase.executar(usuarioId, atorId)).resolves.toBe(ativado);
    expect(ativacao.ativar).toHaveBeenCalledWith(usuarioId, atorId);
  });

  it('delega ator nulo quando não há usuário autenticado', async () => {
    ativacao.ativar.mockResolvedValue(ativado);

    await useCase.executar(usuarioId, null);
    expect(ativacao.ativar).toHaveBeenCalledWith(usuarioId, null);
  });

  it('propaga erros da porta sem alteração', async () => {
    const erro = new Error('Usuário não encontrado');
    ativacao.ativar.mockRejectedValue(erro);

    await expect(useCase.executar(usuarioId, atorId)).rejects.toBe(erro);
  });
});
