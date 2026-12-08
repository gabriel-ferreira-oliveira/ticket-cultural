import { AntecedenciaEmissaoConflito } from "../../domain/errors/evento_antecedencia-emissao-conflito";
import { DataConflitanteErro } from "../../domain/errors/evento_data-conflitante";
import { DataFimAnteriorIgualInicioError } from "../../domain/errors/evento_data-fim-anterior-igual-data-inicio";
import { EventoNaoEncontradoError } from "../../domain/errors/evento_nao-encontrado";
import { UpdateEventoDto } from "../../dto/update-evento.dto";
import { EventoPort } from "../ports/evento.port";
import { HttpStatus } from "@nestjs/common";
import { BusinessException } from "../../../common/exceptions/business.exception";
import { UpdateEventoInput } from "../../utils/evento.input.util";
import { calcularStatusEvento } from '../../utils/evento-status.util';
import { OrganizadorAtivoPort } from '../ports/organizador-ativo.port';


export class EditarEventoUseCase {
    constructor(
        private eventoRepo: EventoPort,
        private organizadorAtivo: OrganizadorAtivoPort,
    ) {}

    async executar(id: string, editarEvento: UpdateEventoDto) {
        const evento = await this.eventoRepo.buscar(id);
        if(!evento) {
            throw new EventoNaoEncontradoError();
        }
        if (editarEvento.id_organizador !== undefined) {
            await this.validarOrganizadorAtivo(
                editarEvento.id_organizador,
                evento.id_organizador,
            );
        }
        const dataInicio = editarEvento.data_horario_inicio ?? evento.data_horario_inicio;
        const antecedencia = editarEvento.antecedencia_emissao_hora ?? evento.antecedencia_emissao_hora;

        const jaExiste = await this.eventoRepo.existeEventoNaData(dataInicio, id);
        if (jaExiste) {
            throw new DataConflitanteErro(dataInicio);
        }

        const dataAtual = new Date();
        const horasAteInicio =
            (dataInicio.getTime() - dataAtual.getTime()) / 3600000;
        if(horasAteInicio < antecedencia) {
            throw new AntecedenciaEmissaoConflito(antecedencia);
        }
        const dataFim =
            editarEvento.data_horario_fim ?? evento.data_horario_fim;
        if(dataFim <= dataInicio) {
            throw new DataFimAnteriorIgualInicioError();
        }
        const input: UpdateEventoInput = {
            id_organizador: editarEvento.id_organizador ?? evento.id_organizador,
            titulo: editarEvento.titulo ?? evento.titulo,
            descricao: editarEvento.descricao ?? evento.descricao,
            antecedencia_emissao_hora: antecedencia,
            tempo_tolerancia: editarEvento.tempo_tolerancia ?? evento.tempo_tolerancia,
            data_horario_inicio: dataInicio,
            data_horario_fim: dataFim,
            status: calcularStatusEvento(dataInicio, dataFim),
            version: editarEvento.version,
        };
        const atualizado = await this.eventoRepo.editar(id, input);
        if(!atualizado) {
            throw new BusinessException(
                'O registro foi alterado por outro usuário. Recarregue e tente novamente.',
                'OPTIMISTIC_LOCK_CONFLICT',
                HttpStatus.CONFLICT,
            );
        }
        return atualizado;
    }

    private async validarOrganizadorAtivo(
        novoId: string,
        atualId: string | undefined,
    ): Promise<void> {
        if (novoId === atualId || (await this.organizadorAtivo.estaAtivo(novoId))) {
            return;
        }
        throw new BusinessException(
            'Organizador desabilitado ou não encontrado',
            'ORGANIZADOR_NOT_FOUND_OR_DISABLED',
            HttpStatus.BAD_REQUEST,
            'id_organizador',
        );
    }
}