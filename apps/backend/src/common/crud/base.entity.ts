import {
  PrimaryGeneratedColumn,
  VersionColumn,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Column,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

export interface CrudEntity {
  id: string | number;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  ultimoUsuarioId: number | null;
}

export abstract class BaseEntity implements CrudEntity {
  @ApiProperty({
    example: 'd84b2c8a-1c32-45c1-8409-51a43ffb90a1',
    description: 'Identificador único (UUID v4)',
  })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({
    example: 1,
    description:
      'Versão do registro para controle de concorrência otimista (optimistic locking)',
  })
  @VersionColumn()
  version!: number;

  @ApiProperty({
    example: '2026-10-28T12:00:00.000Z',
    description: 'Data e hora da criação do registro',
  })
  @CreateDateColumn()
  createdAt!: Date;

  @ApiProperty({
    example: '2026-10-28T12:00:00.000Z',
    description: 'Data e hora da última atualização do registro',
  })
  @UpdateDateColumn()
  updatedAt!: Date;

  @ApiProperty({
    example: null,
    nullable: true,
    description: 'Data e hora da exclusão lógica (soft-delete), se houver',
  })
  @DeleteDateColumn({ nullable: true })
  deletedAt!: Date | null;

  @ApiProperty({
    example: 'be2e9495-5304-46c7-955e-fe02be5af38d',
    nullable: true,
    description: 'ID do último usuário que realizou mutação neste registro',
  })
  @Column({ type: 'integer', nullable: true })
  ultimoUsuarioId!: number | null;
}

/**
 * Variante inteira do BaseEntity para recursos legados ou que precisam de
 * PK SERIAL (ex.: ingressos). O CRUD genérico aceita id numérico quando
 * `CrudConfig.idType` é `integer`.
 */
export abstract class BaseEntityInt implements CrudEntity {
  @ApiProperty({
    example: 1,
    description: 'Identificador único inteiro (SERIAL)',
  })
  @PrimaryGeneratedColumn()
  id!: number;

  @ApiProperty({
    example: 1,
    description:
      'Versão do registro para controle de concorrência otimista (optimistic locking)',
  })
  @VersionColumn()
  version!: number;

  @ApiProperty({
    example: '2026-10-28T12:00:00.000Z',
    description: 'Data e hora da criação do registro',
  })
  @CreateDateColumn()
  createdAt!: Date;

  @ApiProperty({
    example: '2026-10-28T12:00:00.000Z',
    description: 'Data e hora da última atualização do registro',
  })
  @UpdateDateColumn()
  updatedAt!: Date;

  @ApiProperty({
    example: null,
    nullable: true,
    description: 'Data e hora da exclusão lógica (soft-delete), se houver',
  })
  @DeleteDateColumn({ nullable: true })
  deletedAt!: Date | null;

  @ApiProperty({
    example: 1,
    nullable: true,
    description: 'ID do último usuário que realizou mutação neste registro',
  })
  @Column({ type: 'integer', nullable: true })
  ultimoUsuarioId!: number | null;
}
