import { AntecedenciaEmissaoConflito } from "../../domain/errors/evento_antecedencia-emissao-conflito";
import { CamposObrigatoriosError } from "../../domain/errors/evento_campos-obrigatorios";
import { DataConflitanteErro } from "../../domain/errors/evento_data-conflitante";
import { DataFimAnteriorIgualInicioError } from "../../domain/errors/evento_data-fim-anterior-igual-data-inicio";
import { CreateEventoDto } from "../../dto/create-evento.dto";
import { EventoPort } from "../ports/evento.port";
import { calcularStatusEvento } from '../../utils/evento-status.util';


export class CriarEventoUseCase {
    constructor(private eventoRepo: EventoPort) {}

    async executar(criarEvento: CreateEventoDto) {
        if(await this.isEmpty(criarEvento)) {
            throw new CamposObrigatoriosError();
        }
        if(criarEvento.data_horario_fim <= criarEvento.data_horario_inicio) {
            throw new DataFimAnteriorIgualInicioError();
        }
        const eventoConflito = await this.eventoRepo.existeEventoNaData(
            criarEvento.data_horario_inicio,
        );
        if(eventoConflito) {
            throw new DataConflitanteErro(criarEvento.data_horario_inicio);
        }
        const dataAtual = new Date();
        const horasAteInicio =
            (criarEvento.data_horario_inicio.getTime() - dataAtual.getTime()) /
            3600000;
        if(horasAteInicio < criarEvento.antecedencia_emissao_hora) {
            throw new AntecedenciaEmissaoConflito(criarEvento.antecedencia_emissao_hora);
        }
        criarEvento.status = calcularStatusEvento(
            criarEvento.data_horario_inicio,
            criarEvento.data_horario_fim,
        );
        const criado = await this.eventoRepo.criar(criarEvento);

        return criado
    }

    async isEmpty(criarEvento: CreateEventoDto) {
        return (
            !criarEvento.titulo?.trim() ||
            !criarEvento.descricao?.trim() ||
            criarEvento.antecedencia_emissao_hora == null ||
            criarEvento.tempo_tolerancia == null ||
            !criarEvento.data_horario_inicio ||
            !criarEvento.data_horario_fim
        )
    }
}