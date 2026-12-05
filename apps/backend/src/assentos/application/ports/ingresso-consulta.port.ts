export interface IngressoConsultaPort {
  buscarAssentosComIngresso(assentoIds: string[]): Promise<Set<string>>;
  buscarAssentosComIngressoFuturo(assentoIds: string[]): Promise<Set<string>>;
  buscarAssentosComIngressoValidoNoEscopo(
    assentoIds: string[],
    eventoId?: string | null,
  ): Promise<Set<string>>;
}

export const INGRESSO_CONSULTA_PORT = Symbol('INGRESSO_CONSULTA_PORT');
