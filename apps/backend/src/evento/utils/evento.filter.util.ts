export type EventoFilters = {
    data_horario_inicio?: Date;
    data_horario_fim?: Date;
    titulo?: string;
    descricao?: string;
    antecedencia_emissao_hora?: number;
    tempo_tolerancia?: number;
    status?: string;
    organizadorId?: string; 
}