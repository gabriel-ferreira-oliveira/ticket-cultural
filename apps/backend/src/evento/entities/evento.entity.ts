import {
  AfterLoad,
  BeforeInsert,
  BeforeUpdate,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  RelationId,
} from 'typeorm';
import { BaseEntity } from '../../common/crud/base.entity';
import { IsOptional } from 'class-validator';
import { calcularStatusEvento } from '../utils/evento-status.util';
import { Organizador } from '../../organizadores/organizador.entity';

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

  @AfterLoad()
  @BeforeInsert()
  @BeforeUpdate()
  atualizarStatus(): void {
    this.status = calcularStatusEvento(
      this.data_horario_inicio,
      this.data_horario_fim,
    );
  }

  @ManyToOne(() => Organizador, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'id_organizador' })
  organizador!: Organizador;

  @RelationId((evento: Evento) => evento.organizador)
  id_organizador?: string;
}
