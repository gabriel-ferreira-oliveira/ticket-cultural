import { Repository } from 'typeorm';
import { UsuarioOrmEntity } from '../../../users/infrastructure/persistence/entities/usuario.orm-entity';
import { TrocaSenhaPrimeiroAcessoAdapter } from './troca-senha-primeiro-acesso.adapter';

describe('TrocaSenhaPrimeiroAcessoAdapter', () => {
  const update = jest.fn();
  const repository = { update } as unknown as Repository<UsuarioOrmEntity>;
  const adapter = new TrocaSenhaPrimeiroAcessoAdapter(repository);

  beforeEach(() => {
    update.mockReset();
  });

  it('atualiza senha e marca o primeiro acesso como concluído', async () => {
    update.mockResolvedValue({ affected: 1 });

    await expect(
      adapter.trocarSenhaPrimeiroAcesso(42, 'hash-novo'),
    ).resolves.toBe(true);

    expect(update).toHaveBeenCalledTimes(1);
    const [criteria, changes] = update.mock.calls[0] as [
      { id: number; deletedAt: unknown },
      { senhaHash: string; senhaTrocada: boolean; senhaProvisoria: boolean },
    ];
    expect(criteria).toMatchObject({ id: 42 });
    expect(criteria.deletedAt).toBeDefined();
    expect(changes).toEqual({
      senhaHash: 'hash-novo',
      senhaTrocada: true,
      senhaProvisoria: false,
    });
  });

  it('retorna false quando nenhum primeiro acesso pendente foi atualizado', async () => {
    update.mockResolvedValue({ affected: 0 });

    await expect(
      adapter.trocarSenhaPrimeiroAcesso(42, 'hash-novo'),
    ).resolves.toBe(false);
  });
});
