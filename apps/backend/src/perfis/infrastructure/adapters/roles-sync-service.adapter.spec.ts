import { RolesSyncService } from '../../roles-sync.service';
import { RolesSyncServiceAdapter } from './roles-sync-service.adapter';

describe('RolesSyncServiceAdapter', () => {
  const sync = jest.fn();
  const rolesSyncService = {
    sync,
  } as unknown as RolesSyncService;
  const adapter = new RolesSyncServiceAdapter(rolesSyncService);

  const resultado = {
    addedActions: 2,
    removedActions: 1,
    totalActiveActions: 10,
  };

  beforeEach(() => {
    sync.mockReset();
  });

  it('delega a sincronização ao RolesSyncService', async () => {
    sync.mockResolvedValue(resultado);

    await expect(adapter.sincronizar()).resolves.toBe(resultado);
    expect(sync).toHaveBeenCalledWith();
  });

  it('propaga erros do RolesSyncService sem alteração', async () => {
    const erro = new Error('falha na transação');
    sync.mockRejectedValue(erro);

    await expect(adapter.sincronizar()).rejects.toBe(erro);
  });
});
