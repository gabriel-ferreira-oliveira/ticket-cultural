import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { GeradorTokenPort } from '../../application/ports/gerador-token.port';
import { UsuarioAutenticado } from '../../domain/usuario-autenticavel';

@Injectable()
export class JwtGeradorTokenAdapter implements GeradorTokenPort {
  constructor(private readonly jwtService: JwtService) {}

  gerar(usuario: UsuarioAutenticado): Promise<string> {
    return this.jwtService.signAsync({
      email: usuario.email,
      sub: usuario.id,
      nome: usuario.nome,
      exigeAlteracaoSenha: usuario.exigeAlteracaoSenha,
    });
  }
}
