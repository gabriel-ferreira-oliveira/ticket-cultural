import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type {
  AccessLogEntry,
  DashboardAccessLogPort,
} from '../../application/ports/access-log.port';
import { DashboardAccessLog } from '../entities/dashboard-access-log.entity';

@Injectable()
export class TypeOrmAccessLogAdapter implements DashboardAccessLogPort {
  constructor(
    @InjectRepository(DashboardAccessLog)
    private readonly repository: Repository<DashboardAccessLog>,
  ) {}

  async record(entry: AccessLogEntry): Promise<void> {
    await this.repository.save(
      this.repository.create({
        userId: entry.userId,
        action: entry.action,
        outcome: entry.outcome,
        parameters: entry.parameters,
        errorCode: entry.errorCode ?? null,
        correlationId: entry.correlationId ?? null,
        occurredAt: entry.occurredAt,
      }),
    );
  }
}
