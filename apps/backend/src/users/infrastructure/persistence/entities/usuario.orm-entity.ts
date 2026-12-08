import {
  Column,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { FuncionarioOrmEntity } from './funcionario.orm-entity';
import { Perfil } from '../../../../perfis/entities/perfil.entity';
import type { PerfilCodigo } from '../../../../perfis/domain/perfil-codigo';

@Entity('Usuario')
export class UsuarioOrmEntity {
  @PrimaryGeneratedColumn({ name: 'id_usuario' })
  id!: number;

  @Column({ name: 'id_funcionario', type: 'integer', unique: true })
  idFuncionario!: number;

  @OneToOne(() => FuncionarioOrmEntity)
  @JoinColumn({ name: 'id_funcionario', referencedColumnName: 'id' })
  funcionario!: FuncionarioOrmEntity;

  @Column({ name: 'senha_hash', type: 'varchar', length: 255, select: false })
  senhaHash!: string;

  @Column({ name: 'id_perfil', type: 'integer' })
  idPerfil!: PerfilCodigo;

  @ManyToOne(() => Perfil, { nullable: false })
  @JoinColumn({ name: 'id_perfil', referencedColumnName: 'id' })
  perfil!: Perfil;

  @DeleteDateColumn({ name: 'deletedAt', nullable: true })
  deletedAt!: Date | null;

  @Column({ type: 'varchar', length: 254, unique: true })
  email!: string;

  @Column({ name: 'isSenhaTrocada', type: 'boolean', default: false })
  senhaTrocada!: boolean;

  @Column({ name: 'isSenhaProvisoria', type: 'boolean', default: false })
  senhaProvisoria!: boolean;

  @Column({ name: 'tentativas_falhas', type: 'integer', default: 0 })
  tentativasFalhas!: number;

  @Column({ name: 'bloqueado_ate', type: 'timestamptz', nullable: true })
  bloqueadoAte!: Date | null;

  @Column({ name: 'versao_token', type: 'integer', default: 0 })
  versaoToken!: number;

  @Column({ name: 'isSenhaProvisoria', type: 'boolean', default: false, select: false })
  senhaProvisoria!: boolean;

  @Column({ name: 'tentativas_falhas', type: 'integer', default: 0, select: false })
  tentativasFalhas!: number;

  @Column({ name: 'bloqueado_ate', type: 'timestamptz', nullable: true, select: false })
  bloqueadoAte!: Date | null;
}
