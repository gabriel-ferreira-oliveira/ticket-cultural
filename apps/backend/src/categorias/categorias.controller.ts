import { Controller } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createCrudController } from '../common/crud/create-crud-controller';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { CategoriasService } from './categorias.service';
import { Categoria } from './entities/categoria.entity';
import { categoriaCrudConfig } from './categoria.config';

const BaseCrudController = createCrudController(categoriaCrudConfig);

@ApiBearerAuth('JWT-auth')
@ApiTags('categorias')
@Controller('categorias')
export class CategoriasController extends BaseCrudController {
  constructor(
    service: CategoriasService,
    consultarCrud: ConsultarCrud<Categoria>,
  ) {
    super(service, consultarCrud);
  }
}
