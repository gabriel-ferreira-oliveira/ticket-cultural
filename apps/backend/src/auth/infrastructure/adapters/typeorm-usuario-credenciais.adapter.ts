import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UsuarioCredenciaisPort } from '../../application/ports/usuario-credenciais.port';
import { UsuarioComSenha } from '../../domain/usuario-autenticavel';
import { UsuarioOrmEntity } from '../../../users/infrastructure/persistence/entities/usuario.orm-entity';

@Injectable()
export class TypeOrmUsuarioCredenciaisAdapter implements UsuarioCredenciaisPort {
  constructor(private readonly dataSource: DataSource) {}

  async buscarPorEmailComSenha(email: string): Promise<UsuarioComSenha | null> {
    const usuario = await this.dataSource
      .getRepository(UsuarioOrmEntity)
      .createQueryBuilder('usuario')
      .addSelect('usuario.senhaHash')
      .innerJoinAndSelect('usuario.funcionario', 'funcionario')
      .innerJoinAndSelect('funcionario.pessoa', 'pessoa')
      .where('LOWER(usuario.email) = LOWER(:email)', {
        email: email.trim(),
      })
      .andWhere('usuario.deletedAt IS NULL')
      .andWhere('funcionario.deletedAt IS NULL')
      .getOne();

    if (!usuario) {
      return null;
    }

    return {
      id: usuario.id,
      email: usuario.email,
      nome: usuario.funcionario.pessoa.nome,
      ativo: true,
      senha: usuario.senhaHash,
      exigeAlteracaoSenha: !usuario.senhaTrocada,
    };
  }
}
