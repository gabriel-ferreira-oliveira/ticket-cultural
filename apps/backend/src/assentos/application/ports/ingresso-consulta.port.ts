export interface IngressoConsultaPort {
  buscarAssentosComIngresso(assentoIds: string[]): Promise<Set<string>>;
  buscarAssentosComIngressoFuturo(assentoIds: string[]): Promise<Set<string>>;
  existeIngressoValidoNoEscopo(
    assentoIds: string[],
    eventoId?: string | null,
  ): Promise<boolean>;
}

export const INGRESSO_CONSULTA_PORT = Symbol('INGRESSO_CONSULTA_PORT');
