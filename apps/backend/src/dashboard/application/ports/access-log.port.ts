export type AccessAction =
  | 'VIEW'
  | 'REFRESH'
  | 'FILTER'
  | 'COMPARE'
  | 'EVENT_DETAIL'
  | 'REPORT'
  | 'SETTINGS_UPDATE';

export type AccessOutcome = 'SUCCESS' | 'DENIED' | 'FAILED';

export interface AccessLogEntry {
  userId: number | null;
  action: AccessAction;
  outcome: AccessOutcome;
  parameters: Record<string, unknown>;
  errorCode?: string;
  correlationId?: string;
  occurredAt: Date;
}

export interface DashboardAccessLogPort {
  record(entry: AccessLogEntry): Promise<void>;
}

export const DASHBOARD_ACCESS_LOG_PORT = Symbol('DASHBOARD_ACCESS_LOG_PORT');
