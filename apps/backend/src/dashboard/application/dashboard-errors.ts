import { HttpStatus, Logger } from '@nestjs/common';
import { ERROR_CODES, type ApiErrorDetail } from '@repo/utils';
import { BusinessException } from '../../common/exceptions/business.exception';
import {
  EventNotFoundError,
  InsufficientDataError,
  InvalidComparisonSelectionError,
  InvalidPeriodError,
  InvalidReportParametersError,
  InvalidRetentionWindowError,
  NoPriorYearDataError,
} from '../domain/errors';

export const DASHBOARD_ERROR_MESSAGES = {
  DASHBOARD_ACCESS_DENIED:
    'Você não possui permissão para acessar o painel de indicadores',
  DASHBOARD_DATA_LOAD_FAILED:
    'Não foi possível carregar os indicadores. Tente novamente',
  DASHBOARD_FILTER_FAILED:
    'Não foi possível aplicar os filtros. Tente novamente',
  DASHBOARD_INVALID_PERIOD:
    'A data inicial não pode ser posterior à data final',
  DASHBOARD_NO_PRIOR_YEAR_DATA:
    'Não há dados do ano anterior para o mês selecionado',
  DASHBOARD_COMPARISON_INVALID_SELECTION:
    'Selecione de dois a cinco eventos, categorias ou períodos do mesmo tipo para comparar',
  DASHBOARD_REPORT_PERIOD_REQUIRED: 'Informe o período do relatório',
  DASHBOARD_REPORT_INSUFFICIENT_DATA:
    'Não há dados suficientes para gerar o relatório no período informado',
  DASHBOARD_REPORT_FAILED:
    'Não foi possível gerar o relatório. Tente novamente',
  DASHBOARD_RETENTION_WINDOW_INVALID:
    'Informe um número inteiro maior que zero dentro do limite permitido',
  DASHBOARD_SETTINGS_CONFLICT:
    'A configuração foi alterada por outro usuário. Confira o valor atual e tente novamente',
} as const;

export type DashboardErrorCode = keyof typeof DASHBOARD_ERROR_MESSAGES;

const DASHBOARD_ERROR_STATUS: Record<DashboardErrorCode, number> = {
  DASHBOARD_ACCESS_DENIED: HttpStatus.FORBIDDEN,
  DASHBOARD_DATA_LOAD_FAILED: HttpStatus.SERVICE_UNAVAILABLE,
  DASHBOARD_FILTER_FAILED: HttpStatus.SERVICE_UNAVAILABLE,
  DASHBOARD_INVALID_PERIOD: HttpStatus.UNPROCESSABLE_ENTITY,
  DASHBOARD_NO_PRIOR_YEAR_DATA: HttpStatus.UNPROCESSABLE_ENTITY,
  DASHBOARD_COMPARISON_INVALID_SELECTION: HttpStatus.UNPROCESSABLE_ENTITY,
  DASHBOARD_REPORT_PERIOD_REQUIRED: HttpStatus.UNPROCESSABLE_ENTITY,
  DASHBOARD_REPORT_INSUFFICIENT_DATA: HttpStatus.UNPROCESSABLE_ENTITY,
  DASHBOARD_REPORT_FAILED: HttpStatus.SERVICE_UNAVAILABLE,
  DASHBOARD_RETENTION_WINDOW_INVALID: HttpStatus.UNPROCESSABLE_ENTITY,
  DASHBOARD_SETTINGS_CONFLICT: HttpStatus.CONFLICT,
};

export function dashboardException(
  code: DashboardErrorCode,
  options: {
    message?: string;
    field?: string;
    details?: ApiErrorDetail[];
  } = {},
): BusinessException {
  return new BusinessException(
    options.message ?? DASHBOARD_ERROR_MESSAGES[code],
    code,
    DASHBOARD_ERROR_STATUS[code],
    options.details ?? options.field,
  );
}

export function mapDomainError(error: unknown): never {
  if (error instanceof InvalidPeriodError) {
    throw dashboardException('DASHBOARD_INVALID_PERIOD', {
      message: error.message,
      field: 'period',
    });
  }
  if (error instanceof InvalidComparisonSelectionError) {
    throw dashboardException('DASHBOARD_COMPARISON_INVALID_SELECTION');
  }
  if (error instanceof InvalidRetentionWindowError) {
    throw dashboardException('DASHBOARD_RETENTION_WINDOW_INVALID', {
      message: error.message,
      field: 'retention',
    });
  }
  if (error instanceof InvalidReportParametersError) {
    throw dashboardException('DASHBOARD_REPORT_PERIOD_REQUIRED', {
      message: error.message,
      field: 'period',
    });
  }
  if (error instanceof InsufficientDataError) {
    throw dashboardException('DASHBOARD_REPORT_INSUFFICIENT_DATA');
  }
  if (error instanceof EventNotFoundError) {
    throw new BusinessException(
      error.message,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      HttpStatus.NOT_FOUND,
    );
  }
  if (error instanceof NoPriorYearDataError) {
    throw dashboardException('DASHBOARD_NO_PRIOR_YEAR_DATA');
  }
  throw error;
}

export const dashboardAuditLogger = new Logger('DashboardAudit');
