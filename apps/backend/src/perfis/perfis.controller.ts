import { Controller } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createCrudController } from '../common/crud/create-crud-controller';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { ExecutarEscritaCrud } from '../common/crud/application/use-cases/executar-escrita-crud.use-case';
import { CreatePerfilDto, UpdatePerfilDto } from './dto/perfil.dto';
import { Perfil } from './entities/perfil.entity';
import { perfilCrudConfig } from './perfil.config';

const BaseCrudController = createCrudController(perfilCrudConfig);

@ApiBearerAuth('JWT-auth')
@ApiTags('perfis')
@Controller('perfis')
export class PerfisController extends BaseCrudController {
  constructor(
    executarEscritaCrud: ExecutarEscritaCrud<
      Perfil,
      CreatePerfilDto,
      UpdatePerfilDto
    >,
    consultarCrud: ConsultarCrud<Perfil>,
  ) {
    super(executarEscritaCrud, consultarCrud);
  }
}
