import { ResultadoSincronizacaoRoles } from '../../domain/resultado-sincronizacao-roles';
import { SincronizacaoRolesPort } from '../ports/sincronizacao-roles.port';

export class SincronizarCatalogoRoles {
  constructor(private readonly sincronizacao: SincronizacaoRolesPort) {}

  executar(): Promise<ResultadoSincronizacaoRoles> {
    return this.sincronizacao.sincronizar();
  }
}
