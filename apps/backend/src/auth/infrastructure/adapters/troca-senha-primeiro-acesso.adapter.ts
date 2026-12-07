import {Injectable} from '@nestjs/common';
import type { TrocaSenhaPrimeiroAcessoPort } from '../../application/ports/troca-senha-primeiro-acesso.port';
import { UsuarioTrocaSenhaInicial } from '../../domain/usuario-troca-senha';
import { User } from '../../../users/entities/user.entity';
import { Repository } from 'typeorm/browser/repository/Repository.js';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class TrocaSenhaPrimeiroAcessoAdapter implements TrocaSenhaPrimeiroAcessoPort {
  constructor(
    @InjectRepository(User)
    private readonly user: Repository<User>,
  ) {}
  
  async buscaParaTrocaInicial(userId: string): Promise<UsuarioTrocaSenhaInicial | null> {
    const usuario = await this.user
    .createQueryBuilder('user')
    .addSelect('user.senha')
    .where('user.id = :userId', { userId })
    .getOne();
    
    if (!usuario || usuario.deletedAt) {
      return null;
    }
    return {
      id: usuario.id,
      exigeTrocaSenha: usuario.exigeTrocaSenha,
      senhaHash: usuario.senha,
    };
  }

  async trocarSenhaPrimeiroAcesso(userId: string, senhaHash: string): Promise<boolean> {
    const resultado = await this.user
    .createQueryBuilder()
    .update(User)
    .set({ senha: senhaHash, exigeTrocaSenha: false })
    .where('id = :userId', { userId })
    .andWhere('exigeTrocaSenha = :pendente', { pendente: true })
    .andWhere('deletedAt IS NULL')
    .execute();

    return resultado.affected === 1;
  }
}