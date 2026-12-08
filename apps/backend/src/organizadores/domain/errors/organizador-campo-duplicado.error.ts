import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { CampoUnicoOrganizador } from '../organizador.domain';

const ERROS_POR_CAMPO: Record<
  CampoUnicoOrganizador,
  { mensagem: string; codigo: string }
> = {
  nome: {
    mensagem: 'Já existe um organizador com este nome',
    codigo: 'ORGANIZADOR_NOME_EXISTS',
  },
  sigla: {
    mensagem: 'Já existe um organizador com esta sigla',
    codigo: 'ORGANIZADOR_SIGLA_EXISTS',
  },
  email: {
    mensagem: 'Já existe um organizador com este e-mail',
    codigo: 'ORGANIZADOR_EMAIL_EXISTS',
  },
};

export class OrganizadorCampoDuplicadoError extends BusinessException {
  constructor(campo: CampoUnicoOrganizador) {
    const erro = ERROS_POR_CAMPO[campo];
    super(erro.mensagem, erro.codigo, HttpStatus.CONFLICT, campo);
    this.name = 'OrganizadorCampoDuplicadoError';
  }
}
