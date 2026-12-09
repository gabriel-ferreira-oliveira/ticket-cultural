import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  ViewChild,
  afterRenderEffect,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import type {
  AgeBand,
  DashboardFilter,
  PeriodPreset,
  ProtectedCount,
  RetentionUnit,
} from '@repo/utils';
import { AuthService } from '../../../../core/auth/auth.service';
import { ButtonComponent } from '../../../../shared/components/ui/button.component';
import { UiDialogService } from '../../../../shared/components/ui/dialog/ui-dialog.service';
import type { UnsavedChangesAware } from '../../../../shared/components/ui/dialog/unsaved-changes';
import {
  AGE_BAND_LABELS,
  DISABILITY_LABELS,
} from '../../dashboard-labels';
import {
  DashboardErrorAction,
  DashboardStore,
} from '../../dashboard-store.service';
import { DistributionBarsComponent } from '../../components/distribution-bars/distribution-bars.component';
import { DashboardFilterFormComponent } from '../../components/dashboard-filter-form/dashboard-filter-form.component';
import { ErrorStateComponent } from '../../components/error-state/error-state.component';
import { KpiCardComponent } from '../../components/kpi-card/kpi-card.component';
import { OccupancyBarsComponent } from '../../components/occupancy-bars/occupancy-bars.component';
import { TrendChartComponent } from '../../components/trend-chart/trend-chart.component';
import { ViewTabsComponent } from '../../components/view-tabs/view-tabs.component';

@Component({
  selector: 'app-dashboard-overview-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    ButtonComponent,
    KpiCardComponent,
    DashboardFilterFormComponent,
    ViewTabsComponent,
    OccupancyBarsComponent,
    TrendChartComponent,
    DistributionBarsComponent,
    ErrorStateComponent,
  ],
  templateUrl: './dashboard-overview-page.component.html',
  styleUrl: './dashboard-overview-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardOverviewPage implements OnInit, UnsavedChangesAware {
  private readonly dialog = inject(UiDialogService);
  private readonly formBuilder = inject(FormBuilder);
  readonly store = inject(DashboardStore);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('settingsDialog') settingsDialog?: ElementRef<HTMLElement>;

  readonly settingsOpen = signal(false);
  readonly settingsError = signal<string | null>(null);
  private settingsTrigger: HTMLElement | null = null;
  private previousBodyOverflow = '';
  readonly settingsForm = this.formBuilder.nonNullable.group({
    defaultPeriodPreset: this.formBuilder.nonNullable.control<
      Exclude<PeriodPreset, 'CUSTOM'>
    >('SIX_MONTHS'),
    retentionValue: this.formBuilder.nonNullable.control(12, [
      Validators.required,
      Validators.min(1),
    ]),
    retentionUnit: this.formBuilder.nonNullable.control<RetentionUnit>('MONTH'),
    version: this.formBuilder.nonNullable.control(1),
  });

  readonly checkingAccess = computed(() => !this.auth.rolesLoaded());
  readonly allowed = computed(
    () =>
      this.auth.rolesLoaded() && this.auth.hasRole('dashboard:read'),
  );
  readonly overview = this.store.overview;
  readonly options = this.store.options;
  readonly filter = this.store.filter;
  readonly settings = this.store.settings;
  readonly activeView = this.store.activeView;
  readonly chartKind = this.store.chartKind;
  readonly loading = this.store.loading;
  readonly error = this.store.error;
  readonly notice = this.store.notice;
  readonly insufficientData = this.store.insufficientData;
  readonly canGenerateReport = this.store.canGenerateReport;
  readonly canManageSettings = this.store.canManageSettings;

  readonly lastUpdatedLabel = computed(() => {
    const value = this.store.lastUpdated();
    return value
      ? new Intl.DateTimeFormat('pt-BR', {
          dateStyle: 'short',
          timeStyle: 'short',
          timeZone: 'America/Sao_Paulo',
        }).format(new Date(value))
      : 'aguardando dados';
  });

  readonly retentionWindowLabel = computed(() =>
    this.formatWindow(
      this.store.retention()?.window ?? this.store.settings()?.retention,
    ),
  );

  readonly partialEventCount = computed(
    () => this.overview()?.events.filter((event) => event.isPartial).length ?? 0,
  );

  readonly issuedTickets = computed(
    () =>
      this.overview()?.events.reduce(
        (total, event) => total + event.issuedTickets,
        0,
      ) ?? 0,
  );

  readonly occupancyPercent = computed(
    () => this.overview()?.kpis.averageOccupancyRate ?? 0,
  );

  readonly retentionPercent = computed(
    () => this.overview()?.kpis.retentionRate ?? 0,
  );

  readonly validTicketsPercent = computed(() => {
    const data = this.overview();
    if (!data) {
      return 0;
    }
    const issued = this.issuedTickets();
    if (issued <= 0) {
      return data.kpis.validTickets > 0 ? 100 : 0;
    }
    return Math.min(100, (data.kpis.validTickets / issued) * 100);
  });

  readonly accessibilityPercent = computed(() => {
    const data = this.overview();
    const people = data?.kpis.peopleWithDisability;
    if (!data || !people || people.suppressed || !people.value) {
      return 0;
    }
    return Math.min(100, (people.value / Math.max(1, data.kpis.validTickets)) * 100);
  });

  readonly occupancyCaption = computed(() => {
    const data = this.overview();
    if (!data) {
      return '';
    }
    const parts = [`${data.kpis.eventCount} eventos no período`];
    if (this.partialEventCount() > 0) {
      parts.push(`${this.partialEventCount()} parciais fora da média`);
    }
    return parts.join(' · ');
  });

  readonly ticketsCaption = computed(() => {
    const data = this.overview();
    if (!data) {
      return '';
    }
    const issued = this.issuedTickets();
    if (issued >= data.kpis.validTickets && issued > 0) {
      const cancelled = issued - data.kpis.validTickets;
      return `${this.formatNumber(issued)} emitidos · ${this.formatNumber(cancelled)} cancelados`;
    }
    return `${this.formatNumber(data.kpis.validTickets)} válidos no período`;
  });

  readonly ageItems = computed(() =>
    (this.store.profile()?.ageDistribution.items ?? []).map((item) => ({
      label: AGE_BAND_LABELS[item.ageBand],
      count: item.count,
    })),
  );

  readonly locationItems = computed(() =>
    (this.store.profile()?.locationDistribution.items ?? []).map((item) => ({
      label:
        item.neighborhood === 'NOT_INFORMED'
          ? 'Não informado'
          : item.postalCode
            ? `${item.neighborhood} (${item.postalCode})`
            : item.neighborhood,
      count: item.count,
    })),
  );

  readonly accessibilityItems = computed(() =>
    (this.store.accessibility()?.byType ?? []).map((item) => ({
      label: DISABILITY_LABELS[item.type],
      count: item.count,
    })),
  );

  constructor() {
    effect(() => {
      if (!this.allowed()) {
        return;
      }
      untracked(() => this.store.initialize());
    });
    afterRenderEffect(() => {
      if (!this.settingsOpen()) {
        return;
      }
      const dialog = this.settingsDialog?.nativeElement;
      if (!dialog || dialog.contains(document.activeElement)) {
        return;
      }
      dialog
        .querySelector<HTMLElement>(
          'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])',
        )
        ?.focus();
    });
    this.destroyRef.onDestroy(() => this.restoreAfterClose());
  }

  ngOnInit(): void {
    if (this.allowed()) {
      this.store.initialize();
    }
  }

  goToReport(): void {
    void this.router.navigate(['/dashboard/relatorio']);
  }

  goToFilters(): void {
    void this.router.navigate(['/dashboard/filtros']);
  }

  openEvent(eventId: string): void {
    void this.router.navigate(['/dashboard/eventos', eventId]);
  }

  onViewChange(view: 'overview' | 'profile' | 'accessibility' | 'retention'): void {
    this.store.setActiveView(view);
  }

  onFilterApply(filter: DashboardFilter): void {
    this.store.applyFilters(filter);
  }

  onFilterClear(): void {
    this.store.clearFilters();
  }

  setChartKind(kind: 'bars' | 'lines'): void {
    this.store.chartKind.set(kind);
  }

  onCompareChange(event: Event): void {
    this.store.setComparePreviousYear(
      (event.target as HTMLInputElement).checked,
    );
  }

  openSettings(): void {
    const settings = this.settings();
    if (!settings || !this.canManageSettings()) {
      return;
    }
    this.settingsForm.patchValue({
      defaultPeriodPreset: settings.defaultPeriodPreset,
      retentionValue: settings.retention.value,
      retentionUnit: settings.retention.unit,
      version: settings.version,
    });
    this.settingsError.set(null);
    this.settingsTrigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    this.previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    this.settingsOpen.set(true);
  }

  hasUnsavedChanges(): boolean {
    return this.settingsOpen() && this.settingsForm.dirty;
  }

  closeSettings(): void {
    if (!this.hasUnsavedChanges()) {
      this.settingsOpen.set(false);
      this.restoreAfterClose();
      return;
    }
    this.dialog.confirmDiscardChanges().subscribe((confirmed) => {
      if (confirmed) {
        this.settingsForm.markAsPristine();
        this.settingsOpen.set(false);
        this.restoreAfterClose();
      }
    });
  }

  saveSettings(): void {
    this.settingsForm.markAllAsTouched();
    if (this.settingsForm.invalid) {
      return;
    }
    const value = this.settingsForm.getRawValue();
    const maxByUnit =
      value.retentionUnit === 'DAY' ? 3650 : value.retentionUnit === 'MONTH' ? 120 : 10;
    if (value.retentionValue > maxByUnit) {
      const unitLabel =
        value.retentionUnit === 'DAY'
          ? 'dias'
          : value.retentionUnit === 'MONTH'
            ? 'meses'
            : 'anos';
      this.settingsError.set(
        `A janela de retenção é limitada a 10 anos. Informe no máximo ${maxByUnit} ${unitLabel}.`,
      );
      return;
    }
    this.settingsError.set(null);
    this.store.updateSettings({
      defaultPeriodPreset: value.defaultPeriodPreset,
      retention: {
        value: value.retentionValue,
        unit: value.retentionUnit,
      },
      version: value.version,
    });
    this.settingsOpen.set(false);
  }

  restoreAfterClose(): void {
    document.body.style.overflow = this.previousBodyOverflow;
    const trigger = this.settingsTrigger;
    this.settingsTrigger = null;
    trigger?.focus();
  }

  onSettingsKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeSettings();
      return;
    }
    if (event.key !== 'Tab') {
      return;
    }
    const dialog = this.settingsDialog?.nativeElement;
    if (!dialog) {
      return;
    }
    const focusables = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (focusables.length === 0) {
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    const activeInside =
      active instanceof HTMLElement && dialog.contains(active);
    if (event.shiftKey && (!activeInside || active === first)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (!activeInside || active === last)) {
      event.preventDefault();
      first.focus();
    }
  }

  handleErrorAction(action: DashboardErrorAction): void {
    if (action === 'clearFilters') {
      this.store.clearFilters();
    } else if (action === 'login') {
      void this.router.navigate(['/login']);
    } else if (action === 'back') {
      void this.router.navigate(['/dashboard']);
    } else if (
      this.error()?.code === 'DASHBOARD_RETENTION_WINDOW_INVALID' ||
      this.error()?.code === 'DASHBOARD_SETTINGS_CONFLICT'
    ) {
      this.openSettings();
    } else if (this.error()?.code === 'DASHBOARD_NO_PRIOR_YEAR_DATA') {
      this.store.setComparePreviousYear(false);
    } else if (this.error()?.code === 'DASHBOARD_INVALID_PERIOD') {
      void this.router.navigate(['/dashboard/filtros']);
    } else {
      this.store.retry();
    }
  }

  formatPercent(value: number | null | undefined): string {
    return value === null || value === undefined
      ? '—'
      : `${value.toFixed(1).replace('.', ',')}%`;
  }

  formatNumber(value: number | null | undefined): string {
    return new Intl.NumberFormat('pt-BR').format(value ?? 0);
  }

  formatProtected(value: ProtectedCount | null | undefined): string {
    if (!value?.suppressed) {
      return String(value?.value ?? 0);
    }
    return value.reason === 'COMPLEMENTARY' ? 'suprimido' : 'menos de 5';
  }

  ageBandLabel(value: AgeBand): string {
    return AGE_BAND_LABELS[value];
  }

  formatWindow(
    window: { value: number; unit: RetentionUnit } | undefined,
  ): string {
    if (!window) {
      return '12 meses';
    }
    const unit =
      window.unit === 'DAY'
        ? window.value === 1
          ? 'dia'
          : 'dias'
        : window.unit === 'MONTH'
          ? window.value === 1
            ? 'mês'
            : 'meses'
          : window.value === 1
            ? 'ano'
            : 'anos';
    return `${window.value} ${unit}`;
  }
}
