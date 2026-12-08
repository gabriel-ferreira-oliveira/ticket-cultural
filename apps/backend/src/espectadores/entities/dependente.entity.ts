import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  VersionColumn,
} from 'typeorm';
import { EspectadorEntity } from './espectador.entity';
import { TipoDeficienciaEntity } from './tipo-deficiencia.entity';

@Entity('dependente')
@Index('idx_dependente_espectador', ['espectadorId'])
@Check(
  'ck_dependente_deficiencia',
  '"possui_deficiencia" IS TRUE OR "id_tipo_deficiencia" IS NULL',
)
export class DependenteEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id_dependente' })
  id!: string;

  @Column({ name: 'id_espectador', type: 'uuid' })
  espectadorId!: string;

  @ManyToOne(() => EspectadorEntity, { nullable: false })
  @JoinColumn({ name: 'id_espectador', referencedColumnName: 'id' })
  espectador!: EspectadorEntity;

  @Column({ name: 'nome_completo', type: 'varchar', length: 150 })
  nomeCompleto!: string;

  @Column({ name: 'data_nascimento', type: 'date' })
  dataNascimento!: string;

  @Column({ name: 'grau_parentesco', type: 'varchar', length: 100 })
  grauParentesco!: string;

  @Column({ name: 'possui_deficiencia', type: 'boolean', nullable: true, select: false })
  possuiDeficiencia!: boolean | null;

  @Column({
    name: 'id_tipo_deficiencia',
    type: 'integer',
    nullable: true,
    select: false,
  })
  tipoDeficienciaId!: number | null;

  @ManyToOne(() => TipoDeficienciaEntity, { nullable: true })
  @JoinColumn({ name: 'id_tipo_deficiencia', referencedColumnName: 'id' })
  tipoDeficiencia?: TipoDeficienciaEntity | null;

  @VersionColumn() version!: number;
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
  @DeleteDateColumn({ nullable: true }) deletedAt!: Date | null;
}
