import { randomUUID } from 'node:crypto';
import { BusinessException } from '../../common/exceptions/business.exception';
import {
  dashboardAuditLogger,
  dashboardException,
  type DashboardErrorCode,
} from './dashboard-errors';
import type {
  AccessAction,
  AccessLogEntry,
  DashboardAccessLogPort,
} from './ports/access-log.port';
import type { ClockPort } from './ports/clock.port';

export interface Actor {
  userId: string;
  name: string;
  roles: ReadonlySet<string>;
}

export interface AuditDeps {
  accessLog: DashboardAccessLogPort;
  clock: ClockPort;
}

async function safeRecord(
  deps: AuditDeps,
  entry: AccessLogEntry,
): Promise<void> {
  try {
    await deps.accessLog.record(entry);
  } catch (error) {
    dashboardAuditLogger.error(
      'Falha ao gravar DashboardAccessLog',
      error instanceof Error ? error.stack : String(error),
    );
  }
}

export async function authorize(
  deps: AuditDeps,
  actor: Actor,
  permission: string,
  action: AccessAction,
  parameters: Record<string, unknown>,
): Promise<void> {
  if (actor.roles.has(permission)) {
    return;
  }
  await safeRecord(deps, {
    userId: actor.userId,
    action,
    outcome: 'DENIED',
    parameters,
    errorCode: 'DASHBOARD_ACCESS_DENIED',
    occurredAt: deps.clock.now(),
  });
  throw dashboardException('DASHBOARD_ACCESS_DENIED');
}

export async function withAudit<T>(
  deps: AuditDeps,
  actor: Actor,
  action: AccessAction,
  parameters: Record<string, unknown>,
  fallbackCode: DashboardErrorCode,
  work: () => Promise<T>,
): Promise<T> {
  const correlationId = randomUUID();
  try {
    const result = await work();
    await safeRecord(deps, {
      userId: actor.userId,
      action,
      outcome: 'SUCCESS',
      parameters,
      correlationId,
      occurredAt: deps.clock.now(),
    });
    return result;
  } catch (error) {
    const known = error instanceof BusinessException;
    const code = known ? error.code : fallbackCode;
    await safeRecord(deps, {
      userId: actor.userId,
      action,
      outcome: 'FAILED',
      parameters,
      errorCode: code,
      correlationId,
      occurredAt: deps.clock.now(),
    });
    if (known) {
      throw error;
    }
    throw dashboardException(fallbackCode, {
      details: [{ field: 'correlationId', message: correlationId }],
    });
  }
}
