import { Injectable } from '@nestjs/common';
import type { AnalyticalReport } from '@repo/utils';
import type { ReportGeneratorPort } from '../../application/ports/report-generator.port';
import { buildAnalyticalReport } from '../../domain/report';
import type { ReportInput } from '../../domain/report';

@Injectable()
export class TemplateReportGeneratorAdapter implements ReportGeneratorPort {
  generate(input: ReportInput): Promise<AnalyticalReport> {
    return Promise.resolve(buildAnalyticalReport(input));
  }
}
