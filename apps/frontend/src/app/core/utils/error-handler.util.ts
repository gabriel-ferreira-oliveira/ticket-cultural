export function parseAuthError(error: unknown): string {
  const errObj = error as { error?: { error?: string; message?: string | string[] } } | null | undefined;
  if (
    errObj?.error?.error === 'AUTH_USER_INACTIVE' ||
    errObj?.error?.error === 'AUTH_INVALID_CREDENTIALS'
  ) {
    return 'E-mail ou senha incorretos.';
  }
  if (errObj?.error?.error === 'AUTH_ACCOUNT_LOCKED') {
    return 'Limite de tentativas excedido. Tente novamente em 10 minutos.';
  }
  if (errObj?.error?.error === 'AUTH_PASSWORD_CHANGE_REQUIRED') {
    return 'Troque sua senha antes de continuar.';
  }
  if (errObj?.error?.error === 'AUTH_EMAIL_EXISTS') {
    return 'Este e-mail já está em uso.';
  }
  if (errObj?.error?.error === 'AUTH_INVALID_TOKEN') {
    return 'O código de recuperação é inválido ou expirou.';
  }
  if (errObj?.error?.error === 'AUTH_RECOVERY_CODE_INVALID') {
    return 'Código de recuperação incorreto.';
  }
  if (errObj?.error?.error === 'AUTH_RECOVERY_CODE_EXPIRED') {
    return 'Código de recuperação expirado! Solicite novo código.';
  }
  if (errObj?.error?.error === 'AUTH_RECOVERY_CODE_ATTEMPTS_EXCEEDED') {
    return 'Código de recuperação incorreto! Não há mais tentativas restantes. Por favor, solicite um novo código.';
  }
  if (errObj?.error?.message) {
    if (Array.isArray(errObj.error.message)) {
      return errObj.error.message.join(', ');
    }
    return errObj.error.message;
  }
  return 'Ocorreu um erro inesperado. Tente novamente mais tarde.';
}
