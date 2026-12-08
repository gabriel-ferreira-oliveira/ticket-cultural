import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntityInt } from '../../common/crud/base.entity';
import { Ingresso } from './ingresso.entity';

@Entity('ingressos_dependentes')
@Index('UQ_ingressos_dependentes_ingresso_dependente', [
  'ingressoId',
  'dependenteId',
], { unique: true })
export class IngressoDependente extends BaseEntityInt {
  @ApiProperty({ example: 1 })
  @Column({ name: 'ingresso_id', type: 'integer' })
  ingressoId!: number;

  @ManyToOne(() => Ingresso, (ingresso) => ingresso.dependentes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'ingresso_id' })
  ingresso!: Ingresso;

  @ApiProperty({
    example: 42,
    description: 'ID do dependente no módulo de Espectador',
  })
  @Column({ name: 'dependente_id', type: 'integer' })
  dependenteId!: number;

  @ApiProperty({ example: 'João Souza' })
  @Column({ name: 'dependente_nome', type: 'varchar', length: 200 })
  dependenteNome!: string;

  @ApiPropertyOptional({ example: 'Filho', nullable: true })
  @Column({
    name: 'grau_parentesco',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  grauParentesco!: string | null;
}
