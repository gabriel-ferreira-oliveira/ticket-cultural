import { AntecedenciaEmissaoConflito } from "../../domain/errors/evento_antecedencia-emissao-conflito";
import { CamposObrigatoriosError } from "../../domain/errors/evento_campos-obrigatorios";
import { DataConflitanteErro } from "../../domain/errors/evento_data-conflitante";
import { CreateEventoDto } from "../../dto/create-evento.dto";
import { EventoPort } from "../ports/evento.port";
import { Evento } from "../../entities/evento.entity";


export class CriarEventoUseCase {
    constructor(private eventoRepo: EventoPort) {}

    async executar(criarEvento: CreateEventoDto): Promise<Evento> {
        const eventoConflito = await this.eventoRepo.listar(
            {data_horario_inicio: criarEvento.data_horario_inicio}
        );
        if(eventoConflito.length>0) {
            throw new DataConflitanteErro(criarEvento.data_horario_inicio);
        }
        if(await this.isEmpty(criarEvento)) {
            throw new CamposObrigatoriosError();
        }
        const dataAtual = new Date();
        const horasAteInicio =
            (criarEvento.data_horario_inicio.getTime() - dataAtual.getTime()) /
            3600000;
        if(horasAteInicio < criarEvento.antecedencia_emissao_hora) {
            throw new AntecedenciaEmissaoConflito(criarEvento.antecedencia_emissao_hora);
        }
        const criado = await this.eventoRepo.criar(criarEvento);
        if(!criado) {
            throw new Error("Não foi possível criar o evento");
        }
        return criado;
    }

    async isEmpty(criarEvento: CreateEventoDto) {
        return (
            !criarEvento.antecedencia_emissao_hora &&
            !criarEvento.data_horario_fim &&
            !criarEvento.data_horario_inicio &&
            !criarEvento.descricao &&
            !criarEvento.titulo &&
            !criarEvento.tempo_tolerancia
        )
    }
}