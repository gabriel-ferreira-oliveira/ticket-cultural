import Injectable from '@nestjs/common';
import type { TrocaSenhaPrimeiroAcessoPort } from '../../application/ports/troca-senha-primeiro-acesso.port';
import { UsuarioTrocaSenhaInicial } from '../../domain/usuario-troca-senha';

@Injectable()
export class TrocaSenhaPrimeiroAcessoAdapter implements TrocaSenhaPrimeiroAcessoPort {
  constructor(
    private readonly usuarioRecuperacaoPort: TrocaSenhaPrimeiroAcessoPort,
  ) {}
  buscaParaTrocaInicial(userId: string): Promise<UsuarioTrocaSenhaInicial | null> {
    return this.usuarioRecuperacaoPort.buscaParaTrocaInicial(userId);
  }

  trocarSenhaPrimeiroAcesso(userId: string, senhaHash: string): Promise<boolean> {
    return this.usuarioRecuperacaoPort.trocarSenhaPrimeiroAcesso(userId, senhaHash);
  }
}