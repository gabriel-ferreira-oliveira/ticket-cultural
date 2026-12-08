export type EventoInput = {
    id_organizador: string;
    antecedencia_emissao_hora: number;
    tempo_tolerancia: number;
    titulo: string;
    descricao: string;
    data_horario_inicio: Date;
    data_horario_fim: Date;
    status?: string;
}

export type UpdateEventoInput = {
    id_organizador?: string;
    antecedencia_emissao_hora?: number;
    tempo_tolerancia?: number;
    titulo?: string;
    descricao?: string;
    data_horario_inicio?: Date;
    data_horario_fim?: Date;
    status?: string;
    version?: number;
}