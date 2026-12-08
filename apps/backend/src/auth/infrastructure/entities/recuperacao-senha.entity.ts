import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('recuperacao_senha')
export class RecuperacaoSenha {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('IDX_recuperacao_senha_usuario')
  @Column({ type: 'integer' })
  usuarioId!: number;

  @Column({ type: 'varchar', length: 255 })
  codigoHash!: string;

  @Column({ type: 'timestamptz' })
  expiraEm!: Date;

  @Column({ type: 'integer', default: 0 })
  tentativas!: number;

  @Column({ type: 'timestamptz', nullable: true })
  usadoEm!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;
}
