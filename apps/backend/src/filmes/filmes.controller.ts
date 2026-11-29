import { Controller } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createCrudController } from '../common/crud/create-crud-controller';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { FilmesService } from './filmes.service';
import { Filme } from './entities/filme.entity';
import { filmeCrudConfig } from './filme.config';

const BaseCrudController = createCrudController(filmeCrudConfig);

@ApiBearerAuth('JWT-auth')
@ApiTags('filmes')
@Controller('filmes')
export class FilmesController extends BaseCrudController {
  constructor(service: FilmesService, consultarCrud: ConsultarCrud<Filme>) {
    super(service, consultarCrud);
  }
}
