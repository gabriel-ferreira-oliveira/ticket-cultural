import type {
  ConsultaLogsAcesso,
  ListaLogsAcesso,
  LogAcessoConsultaPort,
} from '../ports/log-acesso-consulta.port';

export class ConsultarLogsAcesso {
  constructor(private readonly repositorio: LogAcessoConsultaPort) {}

  executar(input: ConsultaLogsAcesso): Promise<ListaLogsAcesso> {
    return this.repositorio.listar(input);
  }
}
