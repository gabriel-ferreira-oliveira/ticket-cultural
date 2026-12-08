import { CreateEspectador1797000000000 } from '../../../database/migrations-postgres/1797000000000-CreateEspectador';
import { QueryRunner } from 'typeorm';

describe('migration de espectador', () => {
  it('cria espectador UUID vinculado à Pessoa existente por chave inteira', async () => {
    const query = jest.fn().mockResolvedValue(undefined);
    const runner = { query } as unknown as QueryRunner;
    await new CreateEspectador1797000000000().up(runner);
    const sql = query.mock.calls.map((args: unknown[]) => String(args[0])).join('\n');
    expect(sql).toContain('CREATE TABLE "espectador"');
    expect(sql).toContain('"id_espectador" uuid PRIMARY KEY');
    expect(sql).toContain('"id_pessoa" integer UNIQUE NOT NULL');
    expect(sql).toContain('REFERENCES "Pessoa" ("id_pessoa")');
    expect(sql).not.toMatch(/ON\s+DELETE\s+CASCADE/i);
    expect(sql).not.toMatch(/(?:CREATE|ALTER|DROP) TABLE\s+"[Pp]essoa"/i);
  });

  it('reverte apenas a tabela de espectador', async () => {
    const query = jest.fn().mockResolvedValue(undefined);
    await new CreateEspectador1797000000000().down({ query } as unknown as QueryRunner);
    expect(query.mock.calls.map((args: unknown[]) => args[0])).toEqual([
      'DROP TABLE "espectador"',
    ]);
  });
});
