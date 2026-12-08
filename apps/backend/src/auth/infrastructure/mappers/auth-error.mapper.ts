import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { CodigoRecuperacaoExpiradoError } from '../../domain/errors/codigo-recuperacao-expirado.error';
import { CodigoRecuperacaoInvalidoError } from '../../domain/errors/codigo-recuperacao-invalido.error';
import { CodigoRecuperacaoTentativasExcedidasError } from '../../domain/errors/codigo-recuperacao-tentativas-excedidas.error';
import { ContaBloqueadaError } from '../../domain/errors/conta-bloqueada.error';
import { CredenciaisInvalidasError } from '../../domain/errors/credenciais-invalidas.error';
import { NovaSenhaIgualSenhaAnteriorError } from '../../domain/errors/nova-senha-igual-senha-anterior.error';
import { SenhaFracaError } from '../../domain/errors/senha-fraca.error';
import { SenhasNaoCoincidemError } from '../../domain/errors/senhas-nao-coincidem.error';
import { TokenRecuperacaoInvalidoError } from '../../domain/errors/token-recuperacao-invalido.error';
import { TrocaSenhaInicialNaoPendenteError } from '../../domain/errors/troca-senha-inicial-nao-pendente.error';
import { UsuarioInativoError } from '../../domain/errors/usuario-inativo.error';
import { UsuarioNaoEncontradoError } from '../../domain/errors/usuario-nao-encontrado.error';

export function mapearErroDeAutenticacao(erro: unknown): Error {
  if (erro instanceof CredenciaisInvalidasError) {
    return new BusinessException(erro.message, 'AUTH_INVALID_CREDENTIALS');
  }

  if (erro instanceof ContaBloqueadaError) {
    return new BusinessException(
      erro.message,
      'AUTH_ACCOUNT_LOCKED',
      HttpStatus.LOCKED,
    );
  }

  if (erro instanceof UsuarioInativoError) {
    return new BusinessException(
      'E-mail ou senha incorretos.',
      'AUTH_INVALID_CREDENTIALS',
    );
  }

  if (erro instanceof SenhaFracaError) {
    return new BusinessException(erro.message, 'SENHA_FRACA', 400, 'novaSenha');
  }

  if (erro instanceof SenhasNaoCoincidemError) {
    return new BusinessException(
      erro.message,
      'SENHAS_NAO_COINCIDEM',
      400,
      'confirmarNovaSenha',
    );
  }

  if (erro instanceof CodigoRecuperacaoInvalidoError) {
    return new BusinessException(
      erro.message,
      'AUTH_RECOVERY_CODE_INVALID',
    );
  }

  if (erro instanceof CodigoRecuperacaoExpiradoError) {
    return new BusinessException(
      erro.message,
      'AUTH_RECOVERY_CODE_EXPIRED',
    );
  }

  if (erro instanceof CodigoRecuperacaoTentativasExcedidasError) {
    return new BusinessException(
      erro.message,
      'AUTH_RECOVERY_CODE_ATTEMPTS_EXCEEDED',
    );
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
