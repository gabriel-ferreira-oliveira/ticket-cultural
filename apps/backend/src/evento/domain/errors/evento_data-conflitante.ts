import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';

export class DataConflitanteErro extends BusinessException {
    constructor(data: Date) {
        const dataFormatada = [
            String(data.getDate()).padStart(2, '0'),
            String(data.getMonth() + 1).padStart(2, '0'),
            data.getFullYear(),
        ].join('/');
        super(
            `Não é possível realizar a operação porque já existe um evento para a data escolhida (${dataFormatada}).`,
            'EVENTO_DATA_CONFLITANTE',
            HttpStatus.CONFLICT,
        );
        this.name = 'DataConflitanteEventoError';
    }
}