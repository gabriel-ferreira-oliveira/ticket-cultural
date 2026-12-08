import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';

export class DataFimAnteriorIgualInicioError extends BusinessException {
    constructor() {
        super(
            "Data de fim inválida | Conflito data início",
            'EVENTO_DATA_FIM_INVALIDA',
            HttpStatus.BAD_REQUEST,
        );
        this.name = "DataFimAntEqDataInicioErro";
    }
}