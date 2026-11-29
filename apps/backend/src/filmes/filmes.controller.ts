import { Controller } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createCrudController } from '../common/crud/create-crud-controller';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { ExecutarEscritaCrud } from '../common/crud/application/use-cases/executar-escrita-crud.use-case';
import { CreateFilmeDto, UpdateFilmeDto } from './dto/filme.dto';
import { Filme } from './entities/filme.entity';
import { filmeCrudConfig } from './filme.config';

const BaseCrudController = createCrudController(filmeCrudConfig);

@ApiBearerAuth('JWT-auth')
@ApiTags('filmes')
@Controller('filmes')
export class FilmesController extends BaseCrudController {
  constructor(
    executarEscritaCrud: ExecutarEscritaCrud<
      Filme,
      CreateFilmeDto,
      UpdateFilmeDto
    >,
    consultarCrud: ConsultarCrud<Filme>,
  ) {
    super(executarEscritaCrud, consultarCrud);
  }
}
