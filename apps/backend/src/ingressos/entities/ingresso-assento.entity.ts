import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import type { StatusIngresso, TipoAssento } from '@repo/utils';
import { BaseEntityInt } from '../../common/crud/base.entity';
import { Assento } from '../../assentos/entities/assento.entity';
import { Ingresso } from './ingresso.entity';
import { IngressoDependente } from './ingresso-dependente.entity';

@Entity('ingressos_assentos')
@Index('UQ_ingressos_assentos_evento_assento_valido', [
  'eventoId',
  'assentoId',
], { unique: true, where: '"status" = \'VALIDO\'' })
@Index('IDX_ingressos_assentos_ingresso', ['ingressoId'])
@Index('IDX_ingressos_assentos_dependente', ['ingressoDependenteId'])
export class IngressoAssento extends BaseEntityInt {
  @ApiProperty({ example: 1 })
  @Column({ name: 'ingresso_id', type: 'integer' })
  ingressoId!: number;

  @ManyToOne(() => Ingresso, (ingresso) => ingresso.assentos, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'ingresso_id' })
  ingresso!: Ingresso;

  @ApiProperty({
    example: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    description: 'Contrato de Eventos (string temporária)',
  })
  @Column({ name: 'evento_id', type: 'varchar', length: 64 })
  eventoId!: string;

  @ApiProperty({ example: 'd84b2c8a-1c32-45c1-8409-51a43ffb90a1' })
  @Column({ name: 'assento_id', type: 'uuid' })
  assentoId!: string;

  @ManyToOne(() => Assento, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'assento_id' })
  assento!: Assento;

  @ApiProperty({ example: 'C14' })
  @Column({ name: 'assento_identificacao', type: 'varchar', length: 10 })
  assentoIdentificacao!: string;

  @ApiProperty({ enum: ['SIMPLES', 'DUPLO', 'CADEIRANTE'] })
  @Column({ name: 'assento_tipo', type: 'varchar', length: 20 })
  assentoTipo!: TipoAssento;

  @ApiPropertyOptional({
    example: 1,
    nullable: true,
    description: 'null = assento do titular',
  })
  @Column({
    name: 'ingresso_dependente_id',
    type: 'integer',
    nullable: true,
  })
  ingressoDependenteId!: number | null;

  @ManyToOne(() => IngressoDependente, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'ingresso_dependente_id' })
  ingressoDependente!: IngressoDependente | null;

  @ApiProperty({ enum: ['VALIDO', 'CANCELADO'] })
  @Column({ name: 'status', type: 'varchar', length: 20, default: 'VALIDO' })
  status!: StatusIngresso;
}
