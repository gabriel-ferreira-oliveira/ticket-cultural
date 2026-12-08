import { Repository } from 'typeorm';
import { Organizador } from '../organizador.entity';
import { TypeOrmOrganizadorRepositorioAdapter } from './typeorm-organizador-repositorio.adapter';

describe('TypeOrmOrganizadorRepositorioAdapter.listarDesativados', () => {
  it('inclui registros soft-deleted e limita a busca aos organizadores inativos', async () => {
    const organizador = Object.assign(new Organizador(), {
      id: 'organizador-inativo',
      ativo: false,
      deletedAt: new Date(),
    });
    const repositorioTypeOrm = {
      find: jest.fn().mockResolvedValue([organizador]),
    } as unknown as Repository<Organizador>;
    const adapter = new TypeOrmOrganizadorRepositorioAdapter(
      repositorioTypeOrm,
    );

    await expect(adapter.listarDesativados()).resolves.toEqual([organizador]);

    expect(repositorioTypeOrm.find).toHaveBeenCalledWith({
      where: {
        ativo: false,
        deletedAt: expect.any(Object),
      },
      withDeleted: true,
      order: { nome: 'ASC' },
    });
  });
});
