export const EVENTO_DEMO_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';

export interface EventoDemoBase {
  id: string;
  titulo: string;
  descricao: string;
  inicio: Date;
  fim: Date;
}

/**
 * Evento demo compartilhado entre a TV, a gestão de assentos e a emissão.
 * O evento ocorre hoje, das 20h às 22h, no fuso local.
 */
export function criarEventoDemo(agora: Date = new Date()): EventoDemoBase {
  const inicio = new Date(agora);
  inicio.setHours(20, 0, 0, 0);
  const fim = new Date(agora);
  fim.setHours(22, 0, 0, 0);

  return {
    id: EVENTO_DEMO_ID,
    titulo: 'Concerto de Inverno',
    descricao: 'Evento de demonstração da TV do saguão',
    inicio,
    fim,
  };
}
