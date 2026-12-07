import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import type {
  DashboardError,
  DashboardErrorAction,
} from '../../dashboard-store.service';

interface ErrorPresentation {
  title: string;
  actionLabel: string;
  variant: 'error' | 'warn';
}

const PRESENTATIONS: Record<string, ErrorPresentation> = {
  DASHBOARD_ACCESS_DENIED: {
    title: 'Acesso negado',
    actionLabel: 'Voltar',
    variant: 'error',
  },
  DASHBOARD_DATA_LOAD_FAILED: {
    title: 'Falha ao carregar',
    actionLabel: 'Tentar novamente',
    variant: 'error',
  },
  DASHBOARD_FILTER_FAILED: {
    title: 'Falha nos filtros',
    actionLabel: 'Tentar novamente',
    variant: 'error',
  },
  DASHBOARD_INVALID_PERIOD: {
    title: 'Período inválido',
    actionLabel: 'Corrigir',
    variant: 'error',
  },
  DASHBOARD_NO_PRIOR_YEAR_DATA: {
    title: 'Sem ano anterior',
    actionLabel: 'Fechar',
    variant: 'warn',
  },
  DASHBOARD_COMPARISON_INVALID_SELECTION: {
    title: 'Seleção insuficiente',
    actionLabel: 'Corrigir',
    variant: 'warn',
  },
  DASHBOARD_REPORT_PERIOD_REQUIRED: {
    title: 'Relatório: período',
    actionLabel: 'Corrigir',
    variant: 'error',
  },
  DASHBOARD_REPORT_INSUFFICIENT_DATA: {
    title: 'Relatório: sem dados',
    actionLabel: 'Alterar parâmetros',
    variant: 'warn',
  },
  DASHBOARD_REPORT_FAILED: {
    title: 'Relatório: falha',
    actionLabel: 'Tentar novamente',
    variant: 'error',
  },
  DASHBOARD_RETENTION_WINDOW_INVALID: {
    title: 'Janela inválida',
    actionLabel: 'Corrigir',
    variant: 'error',
  },
  DASHBOARD_SETTINGS_CONFLICT: {
    title: 'Conflito de versão',
    actionLabel: 'Corrigir',
    variant: 'warn',
  },
  RESOURCE_NOT_FOUND: {
    title: 'Evento não encontrado',
    actionLabel: 'Voltar',
    variant: 'error',
  },
};

const DEFAULT_PRESENTATION: ErrorPresentation = {
  title: 'Não foi possível concluir',
  actionLabel: 'Tentar novamente',
  variant: 'error',
};

@Component({
  selector: 'app-error-state',
  standalone: true,
  templateUrl: './error-state.component.html',
  styleUrl: './error-state.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorStateComponent {
  readonly error = input.required<DashboardError>();
  readonly action = output<DashboardErrorAction>();

  readonly presentation = computed(
    () => PRESENTATIONS[this.error().code] ?? DEFAULT_PRESENTATION,
  );

  emitAction(): void {
    this.action.emit(this.error().action);
  }
}
