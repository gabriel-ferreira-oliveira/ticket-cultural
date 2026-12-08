import { Repository, SelectQueryBuilder } from 'typeorm';
import { ParsedQuery } from '../../common/crud/crud-query';
import { Evento } from '../entities/evento.entity';
import { EventoRepository } from './typeorm-evento-repositorio.adapter';

describe('EventoRepository.listarPaginado', () => {
  const query: ParsedQuery = {
    page: 2,
    limit: 10,
    sort: [{ field: 'titulo', order: 'ASC' }],
    filters: [
      { field: 'titulo', operator: 'like', value: 'orquestra' },
      { field: 'descricao', operator: 'like', value: 'beethoven' },
    ],
  };

  it('applies case-insensitive partial filters, paging and sorting before counting', async () => {
    const builder = {
      andWhere: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[{ id: 'evento-1' }], 14]),
    } as unknown as jest.Mocked<SelectQueryBuilder<Evento>>;
    const typeormRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(builder),
    } as unknown as Repository<Evento>;
    const repository = new EventoRepository(typeormRepository);

    const listarPaginado = (
      repository as unknown as {
        listarPaginado(consulta: ParsedQuery): Promise<{
          items: Evento[];
          total: number;
        }>;
      }
    ).listarPaginado.bind(repository);
    const result = await listarPaginado(query);

    expect(typeormRepository.createQueryBuilder).toHaveBeenCalledWith('evento');
    expect(builder.andWhere).toHaveBeenCalledWith('evento.deletedAt IS NULL');
    expect(builder.andWhere).toHaveBeenCalledWith(
      'LOWER(evento.titulo) LIKE LOWER(:evento_filter_0)',
      { evento_filter_0: '%orquestra%' },
    );
    expect(builder.andWhere).toHaveBeenCalledWith(
      'LOWER(evento.descricao) LIKE LOWER(:evento_filter_1)',
      { evento_filter_1: '%beethoven%' },
    );
    expect(builder.addOrderBy).toHaveBeenCalledWith('evento.titulo', 'ASC');
    expect(builder.skip).toHaveBeenCalledWith(10);
    expect(builder.take).toHaveBeenCalledWith(10);
    expect(result).toEqual({ items: [{ id: 'evento-1' }], total: 14 });
  });

  describe('EventoRepository.existeEventoNaData', () => {
    it('consulta o dia inteiro e exclui o evento informado', async () => {
      const builder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(1),
      } as unknown as SelectQueryBuilder<Evento>;
      const typeormRepository = {
        createQueryBuilder: jest.fn().mockReturnValue(builder),
      } as unknown as Repository<Evento>;
      const repository = new EventoRepository(typeormRepository);
      const data = new Date(2026, 11, 8, 14, 30);

      await expect(
        repository.existeEventoNaData(data, 'evento-atual'),
      ).resolves.toBe(true);

      expect(typeormRepository.createQueryBuilder).toHaveBeenCalledWith('evento');
      expect(builder.where).toHaveBeenCalledWith(
        'evento.data_horario_inicio >= :inicio',
        { inicio: new Date(2026, 11, 8) },
      );
      expect(builder.andWhere).toHaveBeenNthCalledWith(
        1,
        'evento.data_horario_inicio < :fim',
        { fim: new Date(2026, 11, 9) },
      );
      expect(builder.andWhere).toHaveBeenNthCalledWith(
        2,
        'evento.id != :ignorarId',
        { ignorarId: 'evento-atual' },
      );
    });
  });
});
