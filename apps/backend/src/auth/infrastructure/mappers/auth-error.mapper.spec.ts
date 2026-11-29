import { BusinessException } from '../../../common/exceptions/business.exception';
import { CredenciaisInvalidasError } from '../../domain/errors/credenciais-invalidas.error';
import { UsuarioInativoError } from '../../domain/errors/usuario-inativo.error';
import { mapearErroDeAutenticacao } from './auth-error.mapper';

describe('mapearErroDeAutenticacao', () => {
  it('mapeia CredenciaisInvalidasError para AUTH_INVALID_CREDENTIALS', () => {
    const erro = mapearErroDeAutenticacao(new CredenciaisInvalidasError());

    expect(erro).toBeInstanceOf(BusinessException);
    expect(erro).toMatchObject({
      message: 'E-mail/senha não confere',
      code: 'AUTH_INVALID_CREDENTIALS',
    });
  });

  it('mapeia UsuarioInativoError para AUTH_USER_INACTIVE', () => {
    const erro = mapearErroDeAutenticacao(new UsuarioInativoError());

    expect(erro).toBeInstanceOf(BusinessException);
    expect(erro).toMatchObject({
      message: 'Conta aguardando liberação do administrador',
      code: 'AUTH_USER_INACTIVE',
    });
  });

  it('mantém erros inesperados inalterados', () => {
    const original = new Error('falha inesperada');

    expect(mapearErroDeAutenticacao(original)).toBe(original);
  });
});
