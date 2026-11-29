import { Controller } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createCrudController } from '../common/crud/create-crud-controller';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { PerfisService } from './perfis.service';
import { Perfil } from './entities/perfil.entity';
import { perfilCrudConfig } from './perfil.config';

const BaseCrudController = createCrudController(perfilCrudConfig);

@ApiBearerAuth('JWT-auth')
@ApiTags('perfis')
@Controller('perfis')
export class PerfisController extends BaseCrudController {
  constructor(service: PerfisService, consultarCrud: ConsultarCrud<Perfil>) {
    super(service, consultarCrud);
  }
}
