import type { DashboardSnapshot } from '../../domain/facts';

export interface SnapshotQuery {
  range: { start: string; end: string };
  categoryIds?: string[];
}

export interface DashboardDataPort {
  loadSnapshot(query: SnapshotQuery): Promise<DashboardSnapshot>;
}

export const DASHBOARD_DATA_PORT = Symbol('DASHBOARD_DATA_PORT');
