import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { ExecutarEscritaCrud } from '../common/crud/application/use-cases/executar-escrita-crud.use-case';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
import { Evento } from './entities/evento.entity';
import { EventoController } from './evento.controller';

describe('EventoController', () => {
  it('delegates base CRUD create to ExecutarEscritaCrud', async () => {
    const evento = { id: '22222222-2222-2222-2222-222222222222' } as Evento;
    const escrita = {
      create: jest.fn().mockResolvedValue(evento),
      update: jest.fn(),
      remove: jest.fn(),
    };
    const consulta = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      getMeta: jest.fn(),
      getFilterMeta: jest.fn(),
      getFormMeta: jest.fn(),
    };
    const controller = new EventoController(
      escrita as unknown as ExecutarEscritaCrud<
        Evento,
        CreateEventoDto,
        UpdateEventoDto
      >,
      consulta as unknown as ConsultarCrud<Evento>,
    );
    const dto = { titulo: 'Evento' } as CreateEventoDto;

    await expect(controller.create(dto, null)).resolves.toBe(evento);
    expect(escrita.create).toHaveBeenCalledWith(dto, null);
  });
});
