import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';

export class ExclusaoEventoComEmissaoError extends BusinessException {
    constructor() {
        super(
            "Evento possui ingressos emitidos",
            'EVENTO_COM_INGRESSOS_EMITIDOS',
            HttpStatus.CONFLICT,
        );
        this.name = "ExclusaoEventoComEmissaoErro";
    }
}