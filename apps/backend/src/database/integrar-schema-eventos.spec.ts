import { QueryRunner } from 'typeorm';
import { IntegrarSchemaEventos1797000000005 } from './migrations-postgres/1797000000005-IntegrarSchemaEventos';

describe('IntegrarSchemaEventos', () => {
  it('cria as tabelas em ordem de dependência e usa UUID v4 e exclusão restrita', async () => {
    const query = jest.fn().mockResolvedValue(undefined);
    const runner = { query } as unknown as QueryRunner;
    await new IntegrarSchemaEventos1797000000005().up(runner);
    const comandos = query.mock.calls.map(([sql]: [string]) => sql);
    const indice = (nome: string) => comandos.findIndex((sql) => sql.includes(`CREATE TABLE "${nome}"`));
    expect(indice('evento')).toBeLessThan(indice('ingresso'));
    expect(indice('ingresso')).toBeLessThan(indice('dependente_ingresso'));
    expect(comandos[indice('evento')]).toContain('"data_hora_inicio" timestamp');
    expect(comandos[indice('evento')]).toContain('uuid_generate_v4()');
    expect(comandos[indice('dependente_ingresso')]).toContain('ON DELETE RESTRICT');
    expect(comandos.some((sql) => sql.includes('CREATE TRIGGER "trg_sincronizar_dependente_espectador"'))).toBe(true);
  });
});
