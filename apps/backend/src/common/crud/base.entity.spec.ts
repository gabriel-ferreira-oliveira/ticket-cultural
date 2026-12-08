import { getMetadataArgsStorage } from 'typeorm';
import { BaseEntity, BaseEntityInt } from './base.entity';

describe('BaseEntityInt', () => {
  it('declara PK inteira e as colunas de CrudEntity', () => {
    const columns = getMetadataArgsStorage().columns.filter(
      (column) => column.target === BaseEntityInt,
    );
    const byName = new Map(
      columns.map((column) => [column.propertyName, column]),
    );

    expect(byName.get('id')?.options.primary).toBe(true);
    expect(byName.get('id')?.options.type).toBe(Number);
    expect(byName.get('version')).toBeDefined();
    expect(byName.get('createdAt')).toBeDefined();
    expect(byName.get('updatedAt')).toBeDefined();
    expect(byName.get('deletedAt')).toBeDefined();
    expect(byName.get('ultimoUsuarioId')).toBeDefined();
  });

  it('mantém o BaseEntity UUID original', () => {
    const columns = getMetadataArgsStorage().columns.filter(
      (column) => column.target === BaseEntity,
    );
    const id = columns.find((column) => column.propertyName === 'id');

    expect(id?.options.primary).toBe(true);
    expect(id?.options.type).toBe('uuid');
  });
});
