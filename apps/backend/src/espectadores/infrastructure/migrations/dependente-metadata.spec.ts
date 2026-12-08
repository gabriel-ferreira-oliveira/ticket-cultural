import { DataSource } from 'typeorm';
import { postgresDataSourceOptions } from '../../../database/postgres-data-source';
import { DependenteEntity } from '../../entities/dependente.entity';
import { TipoDeficienciaEntity } from '../../entities/tipo-deficiencia.entity';

describe('metadados de dependentes em PostgreSQL', () => {
  it('mapeia os vínculos e não configura exclusão em cascata', async () => {
    const ds = new DataSource(postgresDataSourceOptions);
    await (ds as unknown as { buildMetadatas(): Promise<void> }).buildMetadatas();
    const dependente = ds.getMetadata(DependenteEntity);
    expect(ds.hasMetadata(TipoDeficienciaEntity)).toBe(true);
    expect(dependente.relations.map((rel) => rel.onDelete)).not.toContain('CASCADE');
    expect(dependente.columns.some((coluna) => coluna.databaseName === 'cpf')).toBe(false);
  });
});
