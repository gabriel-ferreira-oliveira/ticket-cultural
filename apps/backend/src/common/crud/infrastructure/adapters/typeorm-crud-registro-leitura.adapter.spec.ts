import { BaseEntity } from '../../base.entity';
import { TransactionRunner } from '../../transaction-runner';
import { TypeOrmCrudRegistroLeituraAdapter } from './typeorm-crud-registro-leitura.adapter';

class TestEntity extends BaseEntity {
  nome!: string;
}

describe('TypeOrmCrudRegistroLeituraAdapter', () => {
  const runExclusive = jest.fn();
  const findOne = jest.fn();
  const manager = {
    findOne,
  };
  const runner = {
    runExclusive,
  } as unknown as TransactionRunner;
  const adapter = new TypeOrmCrudRegistroLeituraAdapter(runner, TestEntity, [
    'relacao',
  ]);

  const entity = { id: 'registro-1', nome: 'Teste' };

  beforeEach(() => {
    runExclusive.mockReset();
    findOne.mockReset();
    runExclusive.mockImplementation(
      (fn: (m: typeof manager) => Promise<unknown>) => fn(manager),
    );
  });

  it('busca o registro pela entidade e relações configuradas', async () => {
    findOne.mockResolvedValue(entity);

    await expect(adapter.buscarPorId('registro-1')).resolves.toBe(entity);
    expect(findOne).toHaveBeenCalledWith(TestEntity, {
      where: { id: 'registro-1' },
      relations: ['relacao'],
    });
  });

  it('retorna null quando o registro não existe', async () => {
    findOne.mockResolvedValue(null);

    await expect(adapter.buscarPorId('registro-1')).resolves.toBeNull();
  });

  it('propaga erros do repositório sem alteração', async () => {
    const erro = new Error('falha de banco');
    findOne.mockRejectedValue(erro);

    await expect(adapter.buscarPorId('registro-1')).rejects.toBe(erro);
  });
});
