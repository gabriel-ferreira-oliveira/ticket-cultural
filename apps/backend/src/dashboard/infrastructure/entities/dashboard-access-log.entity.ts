import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import type {
  AccessAction,
  AccessOutcome,
} from '../../application/ports/access-log.port';

@Entity('dashboard_access_log')
@Index('IDX_dashboard_access_log_occurred_at', ['occurredAt'])
@Index('IDX_dashboard_access_log_user_id', ['userId'])
export class DashboardAccessLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ format: 'uuid', nullable: true })
  @Column({ type: 'varchar', length: 36, nullable: true })
  userId!: string | null;

  @ApiProperty({
    enum: [
      'VIEW',
      'REFRESH',
      'FILTER',
      'COMPARE',
      'EVENT_DETAIL',
      'REPORT',
      'SETTINGS_UPDATE',
    ],
  })
  @Column({ type: 'varchar', length: 20 })
  action!: AccessAction;

  @ApiProperty({ enum: ['SUCCESS', 'DENIED', 'FAILED'] })
  @Column({ type: 'varchar', length: 10 })
  outcome!: AccessOutcome;

  @ApiProperty({ type: Object })
  @Column({ type: 'simple-json' })
  parameters!: Record<string, unknown>;

  @ApiProperty({ nullable: true })
  @Column({ type: 'varchar', length: 50, nullable: true })
  errorCode!: string | null;

  @ApiProperty({ nullable: true })
  @Column({ type: 'varchar', length: 64, nullable: true })
  correlationId!: string | null;

  @ApiProperty()
  @Column({ type: Date })
  occurredAt!: Date;
}
