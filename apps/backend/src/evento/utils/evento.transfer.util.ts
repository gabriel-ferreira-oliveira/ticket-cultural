import { Evento } from "../entities/evento.entity";
import { EventoInput } from "./evento.input.util";

export async function transfer(eventoInput: EventoInput): Promise<Evento> {
    const evento = new Evento();
    evento.id_organizador = eventoInput.id_organizador;
    evento.antecedencia_emissao_hora = eventoInput.antecedencia_emissao_hora;
    evento.data_horario_inicio = eventoInput.data_horario_inicio;
    evento.data_horario_fim = eventoInput.data_horario_fim;
    evento.titulo = eventoInput.titulo;
    evento.descricao = eventoInput.descricao;
    evento.antecedencia_emissao_hora = eventoInput.antecedencia_emissao_hora;
    evento.tempo_tolerancia = eventoInput.tempo_tolerancia;
    evento.status = eventoInput.status ?? 'Não Iniciado';
    return evento;
}