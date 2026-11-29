import { BusinessException } from '../../../common/exceptions/business.exception';
import { CredenciaisInvalidasError } from '../../domain/errors/credenciais-invalidas.error';
import { TokenRecuperacaoInvalidoError } from '../../domain/errors/token-recuperacao-invalido.error';
import { UsuarioInativoError } from '../../domain/errors/usuario-inativo.error';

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

  return erro instanceof Error ? erro : new Error(String(erro));
}
