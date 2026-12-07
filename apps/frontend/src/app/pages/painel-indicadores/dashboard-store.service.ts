import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Subscription, finalize, timeout } from 'rxjs';
import type {
  AccessibilityIndicator,
  AnalyticalReport,
  ComparisonKind,
  ComparisonItemInput,
  ComparisonResult,
  DashboardFilter,
  DashboardFilterOptions,
  DashboardOverview,
  DashboardProfile,
  DashboardSettingsDto,
  EventDetail,
  EventOccupancy,
  PageResult,
  PeriodPreset,
  ReportRequest,
  RetentionIndicator,
  UpdateDashboardSettingsDto,
} from '@repo/utils';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../shared/components/ui/toast.service';
import { DashboardApi } from './dashboard-api.service';

export type DashboardView =
  | 'overview'
  | 'profile'
  | 'accessibility'
  | 'retention';

export type DashboardErrorAction =
  | 'retry'
  | 'fix'
  | 'clearFilters'
  | 'login'
  | 'back'
  | 'editParams';

export interface DashboardError {
  code: string;
  message: string;
  correlationId?: string;
  action: DashboardErrorAction;
  blocking: boolean;
}

@Injectable({ providedIn: 'root' })
export class DashboardStore {
  private readonly api = inject(DashboardApi);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  private initialized = false;
  private reportSubscription: Subscription | null = null;

  readonly filter = signal<DashboardFilter>({ preset: 'SIX_MONTHS' });
  readonly options = signal<DashboardFilterOptions | null>(null);
  readonly settings = signal<DashboardSettingsDto | null>(null);
  readonly overview = signal<DashboardOverview | null>(null);
  readonly profile = signal<DashboardProfile | null>(null);
  readonly accessibility = signal<AccessibilityIndicator | null>(null);
  readonly retention = signal<RetentionIndicator | null>(null);
  readonly eventsPage = signal<PageResult<EventOccupancy> | null>(null);
  readonly eventDetail = signal<EventDetail | null>(null);
  readonly comparison = signal<ComparisonResult | null>(null);
  readonly report = signal<AnalyticalReport | null>(null);
  readonly activeView = signal<DashboardView>('overview');
  readonly chartKind = signal<'bars' | 'lines'>('lines');
  readonly comparePreviousYear = signal(false);
  readonly loading = signal(false);
  readonly reportLoading = signal(false);
  readonly error = signal<DashboardError | null>(null);
  readonly notice = signal<string | null>(null);
  readonly optionsFailed = signal(false);

  readonly lastUpdated = computed(
    () => this.overview()?.generatedAt ?? null,
  );
  readonly insufficientData = computed(
    () => this.overview()?.insufficientData ?? false,
  );
  readonly canGenerateReport = computed(() =>
    this.auth.hasRole('dashboard:report'),
  );
  readonly canManageSettings = computed(() =>
    this.auth.hasRole('dashboard:settings'),
  );

  initialize(): void {
    if (this.initialized) {
      return;
    }
    this.initialized = true;
    this.loadOptions();
    this.api.settings().subscribe({
      next: (settings) => {
        this.settings.set(settings);
        this.filter.update((current) => ({
          ...current,
          preset: settings.defaultPeriodPreset,
        }));
        this.loadOverview();
      },
      error: () => {
        this.loadOverview();
      },
    });
  }

  refresh(): void {
    this.loadOverview('REFRESH');
    this.reloadActiveView();
  }

  applyFilters(partial: Partial<DashboardFilter>): void {
    this.filter.update((current) => ({ ...current, ...partial }));
    this.comparison.set(null);
    this.notice.set(null);
    this.loadOverview();
    this.reloadActiveView();
  }

  setPreset(preset: PeriodPreset): void {
    this.filter.update((current) => ({
      ...current,
      preset,
      startDate: preset === 'CUSTOM' ? current.startDate : undefined,
      endDate: preset === 'CUSTOM' ? current.endDate : undefined,
    }));
    this.applyFilters({});
  }

  setCustomPeriod(startDate: string, endDate: string): void {
    this.applyFilters({ preset: 'CUSTOM', startDate, endDate });
  }

  clearFilters(): void {
    const preset = this.settings()?.defaultPeriodPreset ?? 'SIX_MONTHS';
    this.filter.set({ preset });
    this.comparison.set(null);
    this.loadOverview();
    this.reloadActiveView();
  }

  setActiveView(view: DashboardView): void {
    this.activeView.set(view);
    if (view === 'overview') {
      if (!this.overview()) {
        this.loadOverview();
      }
      return;
    }
    if (view === 'profile' && !this.profile()) {
      this.loadProfile();
    }
    if (view === 'accessibility' && !this.accessibility()) {
      this.loadAccessibility();
    }
    if (view === 'retention' && !this.retention()) {
      this.loadRetention();
    }
  }

  setComparePreviousYear(value: boolean): void {
    this.comparePreviousYear.set(value);
    this.loadOverview();
  }

  loadEvents(
    page = 1,
    sortBy = 'startsAt',
    sortDir: 'asc' | 'desc' = 'desc',
  ): void {
    this.beginLoading();
    this.api
      .events(this.filter(), sortBy, sortDir, page, 20)
      .pipe(finalize(() => this.endLoading()))
      .subscribe({
        next: (result) => this.eventsPage.set(result),
        error: (error: unknown) =>
          this.handleError(
            error,
            'DASHBOARD_FILTER_FAILED',
            'Não foi possível aplicar os filtros. Tente novamente',
            'retry',
            false,
          ),
      });
  }

  loadEventDetail(eventId: string): void {
    this.beginLoading();
    this.api
      .eventDetail(eventId, this.filter())
      .pipe(finalize(() => this.endLoading()))
      .subscribe({
        next: (detail) => this.eventDetail.set(detail),
        error: (error: unknown) =>
          this.handleError(
            error,
            'DASHBOARD_DATA_LOAD_FAILED',
            'Não foi possível carregar os indicadores. Tente novamente',
            'back',
            true,
          ),
      });
  }

  compare(kind: ComparisonKind, items: ComparisonItemInput[]): void {
    this.beginLoading();
    this.comparison.set(null);
    this.api
      .compare(kind, items, this.filter())
      .pipe(finalize(() => this.endLoading()))
      .subscribe({
        next: (result) => this.comparison.set(result),
        error: (error: unknown) =>
          this.handleError(
            error,
            'DASHBOARD_COMPARISON_INVALID_SELECTION',
            'Selecione de dois a cinco eventos, categorias ou períodos do mesmo tipo para comparar',
            'fix',
            false,
          ),
      });
  }

  generateReport(request: ReportRequest): void {
    this.reportSubscription?.unsubscribe();
    this.report.set(null);
    this.error.set(null);
    this.notice.set(null);
    this.reportLoading.set(true);
    this.reportSubscription = this.api
      .report(request)
      .pipe(
        timeout(30_000),
        finalize(() => this.reportLoading.set(false)),
      )
      .subscribe({
        next: (report) => {
          this.report.set(report);
          this.toast.success('Relatório gerado com sucesso.');
        },
        error: (error: unknown) =>
          this.handleError(
            error,
            'DASHBOARD_REPORT_FAILED',
            'Não foi possível gerar o relatório. Tente novamente',
            'retry',
            false,
          ),
      });
  }

  cancelReport(): void {
    this.reportSubscription?.unsubscribe();
    this.reportSubscription = null;
    this.reportLoading.set(false);
    this.notice.set('Geração do relatório cancelada.');
  }

  updateSettings(update: UpdateDashboardSettingsDto): void {
    this.beginLoading();
    this.api
      .updateSettings(update)
      .pipe(finalize(() => this.endLoading()))
      .subscribe({
        next: (settings) => {
          this.settings.set(settings);
          this.toast.success('Configurações atualizadas.');
          this.loadOverview();
          this.reloadActiveView();
        },
        error: (error: unknown) =>
          this.handleError(
            error,
            'DASHBOARD_SETTINGS_CONFLICT',
            'A configuração foi alterada por outro usuário. Confira o valor atual e tente novamente',
            'fix',
            false,
          ),
      });
  }

  clearError(): void {
    this.error.set(null);
  }

  retry(): void {
    const current = this.error();
    this.clearError();
    if (current?.action === 'clearFilters') {
      this.clearFilters();
      return;
    }
    this.loadOverview();
    this.reloadActiveView();
  }

  private loadOverview(trigger: 'OPEN' | 'REFRESH' = 'OPEN'): void {
    this.beginLoading();
    this.api
      .overview(this.filter(), trigger, this.comparePreviousYear())
      .pipe(finalize(() => this.endLoading()))
      .subscribe({
        next: (overview) => {
          this.overview.set(overview);
          this.notice.set(
            overview.insufficientData
              ? 'Não há dados suficientes para gerar os indicadores'
              : null,
          );
        },
        error: (error: unknown) =>
          this.handleError(
            error,
            'DASHBOARD_DATA_LOAD_FAILED',
            'Não foi possível carregar os indicadores. Tente novamente',
            'retry',
            true,
          ),
      });
  }

  private loadProfile(): void {
    this.beginLoading();
    this.api
      .profile(this.filter())
      .pipe(finalize(() => this.endLoading()))
      .subscribe({
        next: (profile) => this.profile.set(profile),
        error: (error: unknown) =>
          this.handleError(
            error,
            'DASHBOARD_DATA_LOAD_FAILED',
            'Não foi possível carregar os indicadores. Tente novamente',
            'retry',
            true,
          ),
      });
  }

  private loadAccessibility(): void {
    this.beginLoading();
    this.api
      .accessibility(this.filter())
      .pipe(finalize(() => this.endLoading()))
      .subscribe({
        next: (accessibility) => this.accessibility.set(accessibility),
        error: (error: unknown) =>
          this.handleError(
            error,
            'DASHBOARD_DATA_LOAD_FAILED',
            'Não foi possível carregar os indicadores. Tente novamente',
            'retry',
            true,
          ),
      });
  }

  private loadRetention(): void {
    this.beginLoading();
    this.api
      .retention(this.filter())
      .pipe(finalize(() => this.endLoading()))
      .subscribe({
        next: (retention) => this.retention.set(retention),
        error: (error: unknown) =>
          this.handleError(
            error,
            'DASHBOARD_DATA_LOAD_FAILED',
            'Não foi possível carregar os indicadores. Tente novamente',
            'retry',
            true,
          ),
      });
  }

  reloadOptions(): void {
    this.optionsFailed.set(false);
    this.loadOptions();
  }

  private loadOptions(): void {
    this.api.filterOptions().subscribe({
      next: (options) => {
        this.options.set(options);
        this.optionsFailed.set(false);
      },
      error: () => {
        this.options.set(null);
        this.optionsFailed.set(true);
      },
    });
  }

  private reloadActiveView(): void {
    const view = this.activeView();
    if (view === 'profile') {
      this.loadProfile();
    } else if (view === 'accessibility') {
      this.loadAccessibility();
    } else if (view === 'retention') {
      this.loadRetention();
    }
  }

  private pendingCount = 0;

  private beginLoading(): void {
    this.pendingCount += 1;
    this.loading.set(true);
    this.error.set(null);
  }

  private endLoading(): void {
    this.pendingCount = Math.max(0, this.pendingCount - 1);
    if (this.pendingCount === 0) {
      this.loading.set(false);
    }
  }

  private handleError(
    error: unknown,
    fallbackCode: string,
    fallbackMessage: string,
    action: DashboardErrorAction,
    blocking: boolean,
  ): void {
    const httpError = error as HttpErrorResponse;
    const body = httpError.error as
      | { error?: string; message?: string; details?: { field: string; message: string }[] }
      | undefined;
    const correlationId = body?.details?.find(
      (detail) => detail.field === 'correlationId',
    )?.message;
    this.error.set({
      code: body?.error ?? fallbackCode,
      message: body?.message ?? fallbackMessage,
      correlationId,
      action,
      blocking,
    });
    this.reportLoading.set(false);
  }
}
