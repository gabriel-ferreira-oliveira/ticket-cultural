export interface CenarioTvDemoPort {
  estaIndisponivel(identificacao: string): boolean;
}

export const CENARIO_TV_DEMO_PORT = Symbol('CENARIO_TV_DEMO_PORT');
