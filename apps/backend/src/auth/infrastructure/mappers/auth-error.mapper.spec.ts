import { BusinessException } from '../../../common/exceptions/business.exception';
import { CodigoRecuperacaoInvalidoError } from '../../domain/errors/codigo-recuperacao-invalido.error';
import { ContaBloqueadaError } from '../../domain/errors/conta-bloqueada.error';
import { CredenciaisInvalidasError } from '../../domain/errors/credenciais-invalidas.error';
import { NovaSenhaIgualSenhaAnteriorError } from '../../domain/errors/nova-senha-igual-senha-anterior.error';
import { TokenRecuperacaoInvalidoError } from '../../domain/errors/token-recuperacao-invalido.error';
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

  it('mapeia UsuarioInativoError para a mensagem genérica', () => {
    const erro = mapearErroDeAutenticacao(new UsuarioInativoError());

    expect(erro).toBeInstanceOf(BusinessException);
    expect(erro).toMatchObject({
      message: 'E-mail ou senha incorretos.',
      code: 'AUTH_INVALID_CREDENTIALS',
    });
  });

  it('mapeia ContaBloqueadaError para AUTH_ACCOUNT_LOCKED', () => {
    const erro = mapearErroDeAutenticacao(
      new ContaBloqueadaError(new Date(Date.now() + 600_000)),
    );

    expect(erro).toBeInstanceOf(BusinessException);
    expect(erro).toMatchObject({
      message: 'Limite de tentativas excedido. Tente novamente em 10 minutos.',
      code: 'AUTH_ACCOUNT_LOCKED',
      status: 423,
    });
  });

  it('mapeia CodigoRecuperacaoInvalidoError para AUTH_RECOVERY_CODE_INVALID', () => {
    const erro = mapearErroDeAutenticacao(
      new CodigoRecuperacaoInvalidoError(),
    );

    expect(erro).toBeInstanceOf(BusinessException);
    expect(erro).toMatchObject({
      message: 'Código de recuperação inválido.',
      code: 'AUTH_RECOVERY_CODE_INVALID',
    });
  });

  it('mapeia TokenRecuperacaoInvalidoError para AUTH_INVALID_TOKEN', () => {
    const erro = mapearErroDeAutenticacao(new TokenRecuperacaoInvalidoError());

    expect(erro).toBeInstanceOf(BusinessException);
    expect(erro).toMatchObject({
      message: 'Token inválido ou expirado',
      code: 'AUTH_INVALID_TOKEN',
    });
  });

  it('mantém erros inesperados inalterados', () => {
    const original = new Error('falha inesperada');

    expect(mapearErroDeAutenticacao(original)).toBe(original);
  });

  it('mapeia senha repetida para AUTH_NEW_PASSWORD_SAME_AS_OLD', () => {
    const erro = mapearErroDeAutenticacao(
      new NovaSenhaIgualSenhaAnteriorError(),
    );

    expect(erro).toBeInstanceOf(BusinessException);
    expect(erro).toMatchObject({
      message: 'A nova senha não pode ser igual à senha atual.',
      code: 'AUTH_NEW_PASSWORD_SAME_AS_OLD',
    });
  });
});
