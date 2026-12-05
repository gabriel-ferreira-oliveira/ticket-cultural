import { BaseEntity } from '../../base.entity';
import { ParsedQuery } from '../../crud-query';
import { TransactionRunner } from '../../transaction-runner';
import { TypeOrmCrudListaLeituraAdapter } from './typeorm-crud-lista-leitura.adapter';

class TestEntity extends BaseEntity {
  nome!: string;
}

describe('TypeOrmCrudListaLeituraAdapter', () => {
  const runExclusive = jest.fn();
  const createQueryBuilder = jest.fn();
  const leftJoinAndSelect = jest.fn();
  const skip = jest.fn();
  const take = jest.fn();
  const addOrderBy = jest.fn();
  const andWhere = jest.fn();
  const getManyAndCount = jest.fn();

  const qb = {
    leftJoinAndSelect,
    skip,
    take,
    addOrderBy,
    andWhere,
    getManyAndCount,
  };
  const repo = {
    createQueryBuilder,
  };
  const manager = {
    getRepository: jest.fn().mockReturnValue(repo),
  };
  const runner = {
    runExclusive,
  } as unknown as TransactionRunner;
  const adapter = new TypeOrmCrudListaLeituraAdapter(runner, TestEntity, [
    'relacao',
  ]);

  const entity = { id: 'registro-1', nome: 'Teste' };
  const consulta: ParsedQuery = {
    page: 2,
    limit: 5,
    sort: [{ field: 'nome', order: 'DESC' }],
    filters: [],
  };

  beforeEach(() => {
    runExclusive.mockReset();
    createQueryBuilder.mockReset();
    leftJoinAndSelect.mockReset();
    skip.mockReset();
    take.mockReset();
    addOrderBy.mockReset();
    andWhere.mockReset();
    getManyAndCount.mockReset();

    runExclusive.mockImplementation(
      (fn: (m: typeof manager) => Promise<unknown>) => fn(manager),
    );
    createQueryBuilder.mockReturnValue(qb);
    leftJoinAndSelect.mockReturnThis();
    skip.mockReturnThis();
    take.mockReturnThis();
    addOrderBy.mockReturnThis();
    andWhere.mockReturnThis();
    getManyAndCount.mockResolvedValue([[entity], 1]);
  });

  it('monta a query com relações, paginação, ordenação e soft-delete', async () => {
    await expect(adapter.listar(consulta)).resolves.toEqual({
      items: [entity],
      total: 1,
    });

    expect(createQueryBuilder).toHaveBeenCalledWith('entity');
    expect(leftJoinAndSelect).toHaveBeenCalledWith('entity.relacao', 'relacao');
    expect(skip).toHaveBeenCalledWith(5);
    expect(take).toHaveBeenCalledWith(5);
    expect(addOrderBy).toHaveBeenCalledWith('entity.nome', 'DESC');
    expect(andWhere).toHaveBeenCalledWith('entity.deletedAt IS NULL');
  });

  it('propaga erros do repositório sem alteração', async () => {
    const erro = new Error('falha de banco');
    getManyAndCount.mockRejectedValue(erro);

    await expect(adapter.listar(consulta)).rejects.toBe(erro);
  });
});
