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
      leftJoinAndSelect: jest.fn().mockReturnThis(),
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
    expect(builder.leftJoinAndSelect).toHaveBeenCalledWith(
      'evento.organizador',
      'organizador',
    );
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

  describe('EventoRepository de consulta operacional', () => {
    it('filtra exclusão lógica e aplica a janela de emissão inclusiva no PostgreSQL', async () => {
      const builder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([{ id: 'evento-ativo' }]),
      } as unknown as jest.Mocked<SelectQueryBuilder<Evento>>;
      const typeormRepository = {
        createQueryBuilder: jest.fn().mockReturnValue(builder),
      } as unknown as Repository<Evento>;
      const repository = new EventoRepository(typeormRepository);
      const instante = new Date('2026-12-08T12:00:00.000Z');

      await expect(repository.listarEventosComJanelaAberta(instante)).resolves.toEqual([
        { id: 'evento-ativo' },
      ]);

      expect(typeormRepository.createQueryBuilder).toHaveBeenCalledWith('evento');
      expect(builder.where).toHaveBeenCalledWith('evento.deletedAt IS NULL');
      expect(builder.andWhere).toHaveBeenCalledWith(
        'evento.status NOT IN (:...statusIndisponiveis)',
        { statusIndisponiveis: ['Cancelado', 'Desabilitado'] },
      );
      expect(builder.andWhere).toHaveBeenCalledWith(
        "evento.data_horario_inicio - (evento.antecedencia_emissao_hora * INTERVAL '1 hour') <= :instante",
        { instante },
      );
      expect(builder.andWhere).toHaveBeenCalledWith(
        "LEAST(evento.data_horario_inicio + (evento.tempo_tolerancia * INTERVAL '1 minute'), evento.data_horario_fim) >= :instante",
        { instante },
      );
      expect(builder.take).toHaveBeenCalledWith(2);
      jest.mocked(builder.take).mockClear();
      await repository.listarEventosComJanelaAberta(instante, null);
      expect(builder.take).not.toHaveBeenCalled();
    });

    it('consulta próximos eventos do dia pela abertura mais próxima', async () => {
      const builder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      } as unknown as jest.Mocked<SelectQueryBuilder<Evento>>;
      const typeormRepository = {
        createQueryBuilder: jest.fn().mockReturnValue(builder),
      } as unknown as Repository<Evento>;
      const repository = new EventoRepository(typeormRepository);
      const inicioDoDia = new Date('2026-12-08T00:00:00.000Z');
      const fimDoDia = new Date('2026-12-09T00:00:00.000Z');
      const instante = new Date('2026-12-08T10:00:00.000Z');

      await repository.listarEventosDoDia(inicioDoDia, fimDoDia, instante);

      expect(builder.where).toHaveBeenCalledWith('evento.deletedAt IS NULL');
      expect(builder.andWhere).toHaveBeenCalledWith(
        'evento.data_horario_inicio >= :inicioDoDia',
        { inicioDoDia },
      );
      expect(builder.andWhere).toHaveBeenCalledWith(
        'evento.data_horario_inicio < :fimDoDia',
        { fimDoDia },
      );
      expect(builder.andWhere).toHaveBeenCalledWith(
        "evento.data_horario_inicio - (evento.antecedencia_emissao_hora * INTERVAL '1 hour') > :instante",
        { instante },
      );
      expect(builder.orderBy).toHaveBeenCalledWith(
        "evento.data_horario_inicio - (evento.antecedencia_emissao_hora * INTERVAL '1 hour')",
        'ASC',
      );
    });
  });
});
