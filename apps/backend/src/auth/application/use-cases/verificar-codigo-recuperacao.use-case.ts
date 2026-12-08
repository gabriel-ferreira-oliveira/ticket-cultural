import { ValidarCodigoRecuperacao } from './validar-codigo-recuperacao.use-case';

export class VerificarCodigoRecuperacao {
  constructor(private readonly validarCodigo: ValidarCodigoRecuperacao) {}

  async executar(
    email: string,
    codigo: string,
  ): Promise<{ valido: true; expiraEm: string }> {
    const { codigo: registro } = await this.validarCodigo.executar(
      email,
      codigo,
    );

    return {
      valido: true,
      expiraEm: registro.expiraEm.toISOString(),
    };
  }
}
