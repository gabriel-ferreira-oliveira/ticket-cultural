import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';

export class MotivoCancelamentoAusenteErro extends BusinessException {
    constructor(){
        super(
            "Motivo de cancelamento é obrigatório",
            'EVENTO_MOTIVO_CANCELAMENTO_AUSENTE',
            HttpStatus.BAD_REQUEST,
        );
        this.name = "MotivoCancelamentoAusenteError";
    }
}