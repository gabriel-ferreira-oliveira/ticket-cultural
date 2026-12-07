import { Column, Entity, Index } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import type { TipoAssento } from '@repo/utils';
import { BaseEntity } from '../../common/crud/base.entity';

@Entity('assentos')
@Index('IDX_assentos_fila_numero', ['fila', 'numero'], { unique: true })
export class Assento extends BaseEntity {
  @ApiProperty({ example: 'C', description: 'Fileira do assento' })
  @Column({ type: 'varchar', length: 3 })
  fila!: string;

  @ApiProperty({ example: 14, description: 'Número do assento' })
  @Column({ type: 'integer' })
  numero!: number;

  @ApiProperty({ enum: ['SIMPLES', 'DUPLO', 'CADEIRANTE'] })
  @Column({ type: 'varchar', length: 20 })
  tipo!: TipoAssento;

  @ApiProperty({ example: false })
  @Column({ type: 'boolean', default: false })
  preferencial!: boolean;
}
