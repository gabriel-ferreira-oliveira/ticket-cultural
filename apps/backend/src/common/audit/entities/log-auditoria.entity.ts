import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('log_auditoria')
export class LogAuditoria {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  usuarioId!: string | null;

  @Column({ type: 'varchar', length: 50 })
  acao!: string;

  @Column({ type: 'varchar', length: 50 })
  recurso!: string;

  @Column({ type: 'varchar', length: 36 })
  recursoId!: string;

  @Column({ type: 'simple-json', nullable: true })
  valoresAnteriores!: unknown;

  @Column({ type: 'simple-json', nullable: true })
  valoresNovos!: unknown;

  @CreateDateColumn()
  createdAt!: Date;

  @Column({ type: 'varchar', length: 64, nullable: true })
  correlationId!: string | null;
}
