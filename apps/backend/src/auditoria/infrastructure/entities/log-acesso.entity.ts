import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type EventoAcesso =
  | 'LOGIN_SUCESSO'
  | 'LOGIN_FALHA'
  | 'LOGIN_BLOQUEADO'
  | 'LOGIN_INATIVO'
  | 'LOGOUT'
  | 'SESSAO_EXPIRADA'
  | 'ACESSO_NEGADO';

@Entity('log_acesso')
export class LogAcesso {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('IDX_log_acesso_usuario')
  @Column({ type: 'integer', nullable: true })
  usuarioId!: number | null;

  @Index('IDX_log_acesso_email')
  @Column({ type: 'varchar', length: 254 })
  email!: string;

  @Column({ type: 'varchar', length: 40 })
  evento!: EventoAcesso;

  @Column({ type: 'varchar', length: 45, nullable: true })
  origem!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  userAgent!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  detalhe!: string | null;

  @Index('IDX_log_acesso_created_at')
  @CreateDateColumn()
  createdAt!: Date;
}
