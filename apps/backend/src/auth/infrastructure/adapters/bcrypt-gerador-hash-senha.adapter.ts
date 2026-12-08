import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { GeradorHashSenhaPort } from '../../application/ports/gerador-hash-senha.port';

@Injectable()
export class BcryptGeradorHashSenhaAdapter implements GeradorHashSenhaPort {
  gerar(senha: string): Promise<string> {
    return bcrypt.hash(senha, 10);
  }

  comparar(senha: string, hash: string): Promise<boolean> {
    return bcrypt.compare(senha, hash);
  }
}
