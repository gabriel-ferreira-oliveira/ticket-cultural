import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { ComparadorSenhaPort } from '../../application/ports/comparador-senha.port';

@Injectable()
export class BcryptComparadorSenhaAdapter implements ComparadorSenhaPort {
  comparar(senhaTextoPlano: string, senhaHash: string): Promise<boolean> {
    return bcrypt.compare(senhaTextoPlano, senhaHash);
  }
}
