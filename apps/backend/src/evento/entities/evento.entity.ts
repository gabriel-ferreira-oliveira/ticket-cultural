import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../../common/crud/base.entity';
import { IsOptional } from 'class-validator';

@Entity('eventos')
export class Evento extends BaseEntity {
  @Column()
  titulo!: string;

  @Column()
  descricao!: string;

  @Column()
  antecedencia_emissao_hora!: number;

  @Column()
  tempo_tolerancia!: number;

  @Column()
  @IsOptional()
  status!: string;

  @Column()
  data_horario_inicio!: Date;

  @Column()
  data_horario_fim!: Date;

//   @OneToMany({})
//   organizadorId!: string;
}
