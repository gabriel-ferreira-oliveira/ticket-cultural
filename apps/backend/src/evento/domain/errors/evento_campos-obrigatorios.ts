import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';

export class CamposObrigatoriosError extends BusinessException {
    constructor() {
        super(
            "Campos obrigatórios não preenchidos",
            'EVENTO_CAMPOS_OBRIGATORIOS',
            HttpStatus.BAD_REQUEST,
        );
        this.name = "CamposObrigatoriosErro"
    }
}