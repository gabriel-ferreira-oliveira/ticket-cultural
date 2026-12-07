import { CriarEventoUseCase } from './criar-evento.use-case';
import { EventoPort } from '../ports/evento.port';
import { CreateEventoDto } from '../../dto/create-evento.dto';
import { Evento } from '../../entities/evento.entity';

describe('CriarEventoUseCase', () => {
  it('persiste o evento apos as verificacoes existentes', async () => {
    const evento = { id: '2' } as Evento;
    const repositorio = {
      listar: jest.fn().mockResolvedValue([]),
      criar: jest.fn().mockResolvedValue(evento),
    };
    const useCase = new CriarEventoUseCase(
      repositorio as unknown as EventoPort,
    );
    const dto: CreateEventoDto = {
      titulo: 'Evento',
      descricao: 'Descricao',
      antecedencia_emissao_hora: 1,
      tempo_tolerancia: 10,
      status: 'agendado',
      data_horario_inicio: new Date(Date.now() + 86400000),
      data_horario_fim: new Date(Date.now() + 90000000),
    };

    await expect(useCase.executar(dto)).resolves.toBe(evento);
    expect(repositorio.criar).toHaveBeenCalledWith(dto);
  });
});
