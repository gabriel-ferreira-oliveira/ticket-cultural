export interface Evento {
    titulo: string;
    descricao: string;
    antecedencia_emissao_hora: number;
    tempo_tolerancia: number;
    status?: string;
    data_horario_inicio: Date;
    data_horario_fim: Date;
    organizadorId: string;
}