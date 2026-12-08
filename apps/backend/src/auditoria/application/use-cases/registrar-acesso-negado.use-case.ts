import type {
  LogAcessoPort,
  RegistroAcessoNegado,
} from '../ports/log-acesso.port';
import type { LogSistemaPort } from '../ports/log-sistema.port';

export class RegistrarAcessoNegadoUseCase {
  constructor(
    private readonly logAcesso: LogAcessoPort,
    private readonly logSistema: LogSistemaPort,
  ) {}

  async executar(registro: RegistroAcessoNegado): Promise<void> {
    try {
      await this.logAcesso.registrarAcessoNegado(registro);
    } catch (erro: unknown) {
      const tipoErro = erro instanceof Error ? erro.name : 'ErroDesconhecido';

      try {
        await this.logSistema.registrarFalha({
          evento: 'FALHA_AO_REGISTRAR_ACESSO_NEGADO',
          tipoErro,
        });
      } catch {
        // A falha de logging nunca deve liberar a requisição negada.
      }
    }
  }
}
