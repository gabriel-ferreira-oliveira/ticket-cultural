import { DtoMetadataExplorer } from '../../common/crud/metadata/dto-metadata.explorer';
import { eventoCrudConfig } from '../evento.config';
import { CreateEventoDto } from './create-evento.dto';
import { UpdateEventoDto } from './update-evento.dto';

describe('Evento form metadata', () => {
  const explorer = new DtoMetadataExplorer();

  it('describes event date fields as local date-times and hides calculated status', () => {
    const schema = explorer.exploreFormSchema(CreateEventoDto, 'create');

    expect(schema.fields.find((field) => field.name === 'data_horario_inicio'))
      .toMatchObject({
        label: 'Data e horário de início',
        inputType: 'datetime-local',
      });
    expect(schema.fields.find((field) => field.name === 'data_horario_fim'))
      .toMatchObject({
        label: 'Data e horário de término',
        inputType: 'datetime-local',
      });
    expect(schema.fields.find((field) => field.name === 'status')).toMatchObject({
      hidden: true,
      readOnly: true,
    });
  });

  it('exposes version for updates while keeping it hidden from the form', () => {
    const schema = explorer.exploreFormSchema(UpdateEventoDto, 'update');

    expect(schema.fields.find((field) => field.name === 'version')).toMatchObject({
      inputType: 'hidden',
      hidden: true,
    });
  });

  it('publishes only filters backed by the current event contract', () => {
    const filters = eventoCrudConfig.filters;
    if (!filters) {
      throw new Error('Event filters are not configured');
    }

    expect(filters.titulo).toMatchObject({
      defaultOperator: 'like',
      quickFilter: true,
    });
    expect(filters.descricao).toMatchObject({
      defaultOperator: 'like',
      quickFilter: true,
    });
    expect(filters).not.toHaveProperty('organizadorId');
    expect(filters).not.toHaveProperty('categoriaId');
  });
});
