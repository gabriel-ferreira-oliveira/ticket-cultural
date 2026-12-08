import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import {
  mascararCpfUltimos3,
  type StatusIngresso,
} from '@repo/utils';
import { BaseEntityInt } from '../../common/crud/base.entity';
import { Masked } from '../../common/crud/masking/masked.decorator';
import { IngressoAssento } from './ingresso-assento.entity';
import { IngressoDependente } from './ingresso-dependente.entity';

@Entity('ingressos')
@Index('UQ_ingressos_numero', ['numero'], { unique: true })
@Index('UQ_ingressos_evento_espectador_valido', [
  'eventoId',
  'espectadorId',
], { unique: true, where: '"status" = \'VALIDO\'' })
@Index('IDX_ingressos_evento_status', ['eventoId', 'status'])
@Index('IDX_ingressos_titular_cpf', ['titularCpf'])
@Index('IDX_ingressos_titular_nome', ['titularNome'])
export class Ingresso extends BaseEntityInt {
  @ApiProperty({
    example: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    description: 'Contrato de Eventos (string temporária)',
  })
  @Column({ name: 'evento_id', type: 'varchar', length: 64 })
  eventoId!: string;

  @ApiProperty({ example: 'Concerto de Inverno' })
  @Column({ name: 'evento_titulo', type: 'varchar', length: 200 })
  eventoTitulo!: string;

  @ApiProperty({ example: '2026-12-08T20:00:00.000Z' })
  @Column({ name: 'evento_inicio', type: 'timestamp' })
  eventoInicio!: Date;

  @ApiProperty({ example: '2026-12-08T22:00:00.000Z' })
  @Column({ name: 'evento_fim', type: 'timestamp' })
  eventoFim!: Date;

  @ApiProperty({ example: 1 })
  @Column({ name: 'espectador_id', type: 'integer' })
  espectadorId!: number;

  @ApiProperty({ example: 'Maria Souza' })
  @Column({ name: 'titular_nome', type: 'varchar', length: 200 })
  titularNome!: string;

  @ApiProperty({
    example: '52998224725',
    description: 'CPF completo; mascarado na resposta para quem não tem role sensível',
  })
  @Masked({ maskFn: (value) => mascararCpfUltimos3(String(value)) })
  @Column({ name: 'titular_cpf', type: 'varchar', length: 11 })
  titularCpf!: string;

  @ApiProperty({ example: '2026-000123' })
  @Column({ name: 'numero', type: 'varchar', length: 20 })
  numero!: string;

  @ApiProperty({ enum: ['VALIDO', 'CANCELADO'] })
  @Column({ name: 'status', type: 'varchar', length: 20, default: 'VALIDO' })
  status!: StatusIngresso;

  @ApiProperty({ example: '2026-12-08T18:30:00.000Z' })
  @Column({ name: 'emitido_em', type: 'timestamp' })
  emitidoEm!: Date;

  @ApiPropertyOptional({
    example: '2026-12-08T19:00:00.000Z',
    nullable: true,
  })
  @Column({ name: 'cancelado_em', type: 'timestamp', nullable: true })
  canceladoEm!: Date | null;

  @ApiProperty({ example: 1 })
  @Column({ name: 'usuario_emissor_id', type: 'integer' })
  usuarioEmissorId!: number;

  @ApiPropertyOptional({ example: 2, nullable: true })
  @Column({
    name: 'usuario_cancelamento_id',
    type: 'integer',
    nullable: true,
  })
  usuarioCancelamentoId!: number | null;

  @ApiPropertyOptional({
    example: 'Troca de assento',
    nullable: true,
  })
  @Column({
    name: 'motivo_cancelamento',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  motivoCancelamento!: string | null;

  @ApiProperty({ example: 1 })
  @Column({ name: 'vias_impressas', type: 'integer', default: 1 })
  viasImpressas!: number;

  @ApiPropertyOptional({
    example: 10,
    nullable: true,
    description: 'Ingresso que originou esta troca',
  })
  @Column({ name: 'ingresso_origem_id', type: 'integer', nullable: true })
  ingressoOrigemId!: number | null;

  @ManyToOne(() => Ingresso, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'ingresso_origem_id' })
  ingressoOrigem!: Ingresso | null;

  @ApiProperty({ type: () => [IngressoAssento] })
  @OneToMany(() => IngressoAssento, (assento) => assento.ingresso)
  assentos!: IngressoAssento[];

  @ApiProperty({ type: () => [IngressoDependente] })
  @OneToMany(() => IngressoDependente, (dependente) => dependente.ingresso)
  dependentes!: IngressoDependente[];

  get assentosIdentificacao(): string[] {
    return Array.isArray(this.assentos)
      ? this.assentos.map((assento) => assento.assentoIdentificacao)
      : [];
  }

  get dependentesNomes(): string[] {
    return Array.isArray(this.dependentes)
      ? this.dependentes.map((dependente) => dependente.dependenteNome)
      : [];
  }

  toJSON(): Record<string, unknown> {
    return Object.assign({}, this, {
      assentosIdentificacao: this.assentosIdentificacao,
      dependentesNomes: this.dependentesNomes,
    }) as unknown as Record<string, unknown>;
  }
}
