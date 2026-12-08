import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('tipo_deficiencia')
export class TipoDeficienciaEntity {
  @PrimaryGeneratedColumn({ name: 'id_deficiencia', type: 'integer' })
  id!: number;

  @Column({
    name: 'tipo_deficiencia',
    type: 'varchar',
    length: 100,
    unique: true,
  })
  descricao!: string;
}
