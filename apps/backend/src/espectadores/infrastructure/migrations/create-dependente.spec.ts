import { QueryRunner } from 'typeorm';
import { CreateDependente1797000000001 } from '../../../database/migrations-postgres/1797000000001-CreateDependente';

describe('migration de dependente', () => {
  it('cria tabela própria sem CPF e com vínculo restrito ao espectador', async () => {
    const query = jest.fn().mockResolvedValue(undefined);
    await new CreateDependente1797000000001().up({
      query,
    } as unknown as QueryRunner);
    const sql = query.mock.calls
      .map((args: unknown[]) => String(args[0]))
      .join('\n');
    expect(sql).toContain('REFERENCES "espectador" ("id_espectador")');
    expect(sql).toContain('REFERENCES "tipo_deficiencia" ("id_deficiencia")');
    expect(sql).toContain(
      'CHECK ("possui_deficiencia" OR "id_tipo_deficiencia" IS NULL)',
    );
    expect(sql).toContain("('Visual'), ('Auditiva'), ('Física')");
    expect(sql).not.toMatch(/\bcpf\b/i);
    expect(sql).not.toMatch(/ON\s+DELETE\s+CASCADE/i);
  });
});
