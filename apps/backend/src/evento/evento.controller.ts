import { Controller } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createCrudController } from '../common/crud/create-crud-controller';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { ExecutarEscritaCrud } from '../common/crud/application/use-cases/executar-escrita-crud.use-case';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
import { Evento } from './entities/evento.entity';
import { eventoCrudConfig } from './evento.config';

const BaseCrudController = createCrudController(eventoCrudConfig);

@ApiBearerAuth('JWT-auth')
@ApiTags('eventos')
@Controller('eventos')
export class EventoController extends BaseCrudController {
  constructor(
    executarEscritaCrud: ExecutarEscritaCrud<
      Evento,
      CreateEventoDto,
      UpdateEventoDto
    >,
    consultarCrud: ConsultarCrud<Evento>,
  ) {
    super(executarEscritaCrud, consultarCrud);
  }
}