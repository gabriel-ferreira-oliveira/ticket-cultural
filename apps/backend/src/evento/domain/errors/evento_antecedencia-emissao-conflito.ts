import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';

export class AntecedenciaEmissaoConflito extends BusinessException {
    constructor(antecedencia: number) {
        super(
            `Tempo de ${antecedencia}h é conflitante com janela de tempo atual do início`,
            'ANTECEDENCIA_EMISSAO_CONFLITO',
            HttpStatus.BAD_REQUEST,
        );
        this.name = "AntecedenciaEmissaoJanelaInvalidaErro";
    }
}