import { FuncionalidadeCatalogo } from '../../domain/catalogo-roles';
import { CatalogoRolesPort } from '../ports/catalogo-roles.port';

export class ConsultarCatalogoRoles {
  constructor(private readonly catalogo: CatalogoRolesPort) {}

  async executar(): Promise<{ funcionalidades: FuncionalidadeCatalogo[] }> {
    return { funcionalidades: await this.catalogo.listar() };
  }
}
