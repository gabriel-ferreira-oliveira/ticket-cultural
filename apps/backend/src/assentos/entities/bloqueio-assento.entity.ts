import { Column, Entity, Index, ManyToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import type { AbrangenciaBloqueio, MotivoBloqueio } from '@repo/utils';
import { BaseEntity } from '../../common/crud/base.entity';
import { Assento } from './assento.entity';

@Entity('bloqueios_assento')
@Index('IDX_bloqueios_assento_ativo', ['assentoId'], {
  where: '"desbloqueadoEm" IS NULL',
})
export class BloqueioAssento extends BaseEntity {
  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'uuid' })
  assentoId!: string;

  @ManyToOne(() => Assento, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'assentoId' })
  assento!: Assento;

  @ApiProperty({ format: 'uuid', nullable: true })
  @Column({ type: 'uuid', nullable: true })
  eventoId!: string | null;

  @ApiProperty({ enum: ['MANUTENCAO', 'RESERVA'] })
  @Column({ type: 'varchar', length: 20 })
  motivo!: MotivoBloqueio;

  @ApiProperty({ enum: ['TODOS', 'EVENTO'] })
  @Column({ type: 'varchar', length: 20 })
  abrangencia!: AbrangenciaBloqueio;

  @ApiProperty({ maxLength: 200, nullable: true })
  @Column({ type: 'varchar', length: 200, nullable: true })
  observacao!: string | null;

  @ApiProperty({ format: 'uuid' })
  @Column({ type: 'uuid' })
  usuarioId!: string;

  @ApiProperty()
  @Column({ type: Date })
  bloqueadoEm!: Date;

  @ApiProperty({ nullable: true })
  @Column({ type: Date, nullable: true })
  desbloqueadoEm!: Date | null;

  @ApiProperty({ format: 'uuid', nullable: true })
  @Column({ type: 'uuid', nullable: true })
  usuarioDesbloqueioId!: string | null;
}
