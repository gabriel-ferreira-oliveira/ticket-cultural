import type { AnalyticalReport } from '@repo/utils';
import type { ReportInput } from '../../domain/report';

export interface ReportGeneratorPort {
  generate(input: ReportInput): Promise<AnalyticalReport>;
}

export const REPORT_GENERATOR_PORT = Symbol('REPORT_GENERATOR_PORT');
