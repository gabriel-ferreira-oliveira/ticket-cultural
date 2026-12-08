import { BusinessException } from '../../../common/exceptions/business.exception';
import { CredenciaisInvalidasError } from '../../domain/errors/credenciais-invalidas.error';
import { NovaSenhaIgualSenhaAnteriorError } from '../../domain/errors/nova-senha-igual-senha-anterior.error';
import { TokenRecuperacaoInvalidoError } from '../../domain/errors/token-recuperacao-invalido.error';
import { TrocaSenhaInicialNaoPendenteError } from '../../domain/errors/troca-senha-inicial-nao-pendente.error';
import { UsuarioInativoError } from '../../domain/errors/usuario-inativo.error';
import { UsuarioNaoEncontradoError } from '../../domain/errors/usuario-nao-encontrado.error';

export function mapearErroDeAutenticacao(erro: unknown): Error {
  if (erro instanceof CredenciaisInvalidasError) {
    return new BusinessException(erro.message, 'AUTH_INVALID_CREDENTIALS');
  }

  if (erro instanceof UsuarioInativoError) {
    return new BusinessException(erro.message, 'AUTH_USER_INACTIVE');
  }

  if (erro instanceof TokenRecuperacaoInvalidoError) {
    return new BusinessException(erro.message, 'AUTH_INVALID_TOKEN');
  }

  if (erro instanceof TrocaSenhaInicialNaoPendenteError) {
    return new BusinessException(
      erro.message,
      'AUTH_FIRST_ACSSESS_NOT_PENDENT',
    );
  }

  if (erro instanceof UsuarioNaoEncontradoError) {
    return new BusinessException(erro.message, 'AUTH_USER_NOT_FOUND');
  }

  if (erro instanceof NovaSenhaIgualSenhaAnteriorError) {
    return new BusinessException(erro.message, 'AUTH_NEW_PASSWORD_SAME_AS_OLD');
  }

  return erro instanceof Error ? erro : new Error(String(erro));
}
