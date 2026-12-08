import { QueryRunner } from 'typeorm';
import { PrepararUuid1793499999999 } from './migrations-postgres/1793499999999-PrepararUuid';
import { CreateDashboardSettings1793500000000 } from './migrations-postgres/1793500000000-CreateDashboardSettings';

describe('PrepararUuid', () => {
  it('prepara a extensão antes do dashboard e não a remove na reversão', async () => {
    const query = jest.fn().mockResolvedValue(undefined);
    const runner = { query } as unknown as QueryRunner;
    const preparacao = new PrepararUuid1793499999999();
    expect(Number(preparacao.name.slice(-13))).toBeLessThan(
      Number(new CreateDashboardSettings1793500000000().name.slice(-13)),
    );
    await preparacao.up(runner);
    expect(query).toHaveBeenCalledWith('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
    await preparacao.down();
    expect(query).toHaveBeenCalledTimes(1);
  });
});
