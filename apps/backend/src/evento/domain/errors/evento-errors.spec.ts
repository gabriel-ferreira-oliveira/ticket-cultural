import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { AntecedenciaEmissaoConflito } from './evento_antecedencia-emissao-conflito';
import { ExclusaoEventoComEmissaoError } from './evento_cancelar-evento-com-emissao';
import { CamposObrigatoriosError } from './evento_campos-obrigatorios';
import { DataConflitanteErro } from './evento_data-conflitante';
import { DataFimAnteriorIgualInicioError } from './evento_data-fim-anterior-igual-data-inicio';
import { EventoNaoEncontradoError } from './evento_nao-encontrado';
import { MotivoCancelamentoAusenteErro } from './evento_motivo-cancelamento-faltante';

const conflitos = [
  {
    name: 'AntecedenciaEmissaoJanelaInvalidaErro',
    create: () => new AntecedenciaEmissaoConflito(24),
    message: 'Tempo de 24h é conflitante com janela de tempo atual do início',
    code: 'ANTECEDENCIA_EMISSAO_CONFLITO',
    status: HttpStatus.BAD_REQUEST,
  },
  {
    name: 'ExclusaoEventoComEmissaoErro',
    create: () => new ExclusaoEventoComEmissaoError(),
    message: 'Evento possui ingressos emitidos',
    code: 'EVENTO_COM_INGRESSOS_EMITIDOS',
    status: HttpStatus.CONFLICT,
  },
  {
    name: 'CamposObrigatoriosErro',
    create: () => new CamposObrigatoriosError(),
    message: 'Campos obrigatórios não preenchidos',
    code: 'EVENTO_CAMPOS_OBRIGATORIOS',
    status: HttpStatus.BAD_REQUEST,
  },
  {
    name: 'DataConflitanteEventoError',
    create: () => new DataConflitanteErro(new Date(2026, 0, 2)),
    message:
      'Não é possível realizar a operação porque já existe um evento para a data escolhida (02/01/2026).',
    code: 'EVENTO_DATA_CONFLITANTE',
    status: HttpStatus.CONFLICT,
  },
  {
    name: 'DataFimAntEqDataInicioErro',
    create: () => new DataFimAnteriorIgualInicioError(),
    message: 'Data de fim inválida | Conflito data início',
    code: 'EVENTO_DATA_FIM_INVALIDA',
    status: HttpStatus.BAD_REQUEST,
  },
  {
    name: 'EventoNaoEncontradoErro',
    create: () => new EventoNaoEncontradoError(),
    message: 'Evento não foi encontrado',
    code: 'EVENTO_NAO_ENCONTRADO',
    status: HttpStatus.NOT_FOUND,
  },
  {
    name: 'MotivoCancelamentoAusenteError',
    create: () => new MotivoCancelamentoAusenteErro(),
    message: 'Motivo de cancelamento é obrigatório',
    code: 'EVENTO_MOTIVO_CANCELAMENTO_AUSENTE',
    status: HttpStatus.BAD_REQUEST,
  },
];

describe('erros do domínio de eventos', () => {
  it.each(conflitos)(
    'mantém a mensagem e retorna código HTTP para $name',
    ({ name, create, message, code, status }) => {
      const error: BusinessException = create();

      expect(error.name).toBe(name);
      expect(error.message).toBe(message);
      expect(error.code).toBe(code);
      expect(error.getStatus()).toBe(status);
      expect(error.getResponse()).toMatchObject({
        message,
        error: code,
        statusCode: status,
      });
    },
  );
});
