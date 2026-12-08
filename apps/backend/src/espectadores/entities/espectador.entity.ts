import { Column, CreateDateColumn, DeleteDateColumn, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn, VersionColumn } from 'typeorm';
import type { CrudEntity } from '../../common/crud/base.entity';
import { Pessoa } from '../../users/infrastructure/persistence/entities/pessoa.orm-entity';

@Entity('espectador')
export class EspectadorEntity implements CrudEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id_espectador' })
  id!: string;

  @Column({ name: 'id_pessoa', type: 'integer', unique: true })
  idPessoa!: number;

  @OneToOne(() => Pessoa, { nullable: false })
  @JoinColumn({ name: 'id_pessoa', referencedColumnName: 'id' })
  pessoa!: Pessoa;

  @Column({ name: 'id_tipo_deficiencia', type: 'integer', nullable: true, select: false })
  idTipoDeficiencia!: number | null;

  @Column({ name: 'possui_deficiencia', type: 'boolean', nullable: true, select: false })
  possuiDeficiencia!: boolean | null;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @VersionColumn()
  version!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn({ nullable: true })
  deletedAt!: Date | null;

  @Column({ type: 'integer', nullable: true })
  ultimoUsuarioId!: number | null;
}
