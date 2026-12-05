import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Pessoa } from './pessoa.orm-entity';

@Entity('Funcionario')
export class FuncionarioOrmEntity {
  @PrimaryGeneratedColumn({ name: 'id_funcionario' })
  id!: number;

  @Column({ name: 'id_pessoa', type: 'integer', unique: true })
  idPessoa!: number;

  @OneToOne(() => Pessoa)
  @JoinColumn({ name: 'id_pessoa', referencedColumnName: 'id' })
  pessoa!: Pessoa;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt!: Date;

  @DeleteDateColumn({ name: 'deletedAt', nullable: true })
  deletedAt!: Date | null;
}
