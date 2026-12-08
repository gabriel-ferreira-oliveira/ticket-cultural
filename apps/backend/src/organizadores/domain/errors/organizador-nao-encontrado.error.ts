import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';

export class OrganizadorNaoEncontradoError extends BusinessException {
  constructor(
    mensagem = 'Organizador não encontrado',
    codigo = 'ORGANIZADOR_NOT_FOUND',
  ) {
    super(mensagem, codigo, HttpStatus.NOT_FOUND);
    this.name = 'OrganizadorNaoEncontradoError';
  }
}
