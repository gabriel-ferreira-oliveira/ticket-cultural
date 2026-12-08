import { SetMetadata } from '@nestjs/common';

export const PERMITIR_SENHA_PENDENTE_KEY = 'permitirSenhaPendente';

export const PermitirSenhaPendente = (): MethodDecorator & ClassDecorator =>
  SetMetadata(PERMITIR_SENHA_PENDENTE_KEY, true);
