import {
  ChangeDetectionStrategy,
  Component,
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
import type { ReportRequest } from '@repo/utils';
import { AuthService } from '../../../../core/auth/auth.service';
import { ButtonComponent } from '../../../../shared/components/ui/button.component';
import { UiDateInputComponent } from '../../../../shared/components/ui/date-input.component';
import { dataIsoValidaValidator } from '../../../../shared/utils/date-br.util';
import {
  DashboardErrorAction,
  DashboardStore,
} from '../../dashboard-store.service';
import { ErrorStateComponent } from '../../components/error-state/error-state.component';

@Component({
  selector: 'app-dashboard-report-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    ButtonComponent,
    UiDateInputComponent,
    ErrorStateComponent,
  ],
  templateUrl: './dashboard-report-page.component.html',
  styleUrl: './dashboard-report-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardReportPage {
  private readonly formBuilder = inject(FormBuilder);
  readonly store = inject(DashboardStore);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private prefilled = false;

  readonly allowed = computed(
    () =>
      this.auth.rolesLoaded() &&
      this.auth.hasRole('dashboard:report') &&
      this.auth.hasRole('dashboard:read'),
  );
  readonly error = this.store.error;
  readonly report = this.store.report;
  readonly reportLoading = this.store.reportLoading;
  readonly options = this.store.options;
  readonly overview = this.store.overview;
  readonly localError = signal<string | null>(null);
  readonly categories = computed(() => this.options()?.categories ?? []);
  readonly eventOptions = computed(() => {
    const fromOverview = this.overview()?.events ?? [];
    const all =
      fromOverview.length > 0
        ? fromOverview
        : (this.store.eventsPage()?.items ?? []);
    return all.filter((event) => !event.isPartial);
  });

  readonly form = this.formBuilder.nonNullable.group({
    startDate: this.formBuilder.nonNullable.control('', [
      Validators.required,
      dataIsoValidaValidator,
    ]),
    endDate: this.formBuilder.nonNullable.control('', [
      Validators.required,
      dataIsoValidaValidator,
    ]),
    categoryId: this.formBuilder.nonNullable.control(''),
    eventId: this.formBuilder.nonNullable.control(''),
    compare: this.formBuilder.nonNullable.control(false),
    compareStart: this.formBuilder.nonNullable.control('', [
      dataIsoValidaValidator,
    ]),
    compareEnd: this.formBuilder.nonNullable.control('', [
      dataIsoValidaValidator,
    ]),
  });

  constructor() {
    effect(() => {
      if (!this.allowed()) {
        return;
      }
      untracked(() => {
        this.store.initialize();
        if (!this.store.eventsPage()) {
          this.store.loadEvents();
        }
      });
    });

    effect(() => {
      const range = this.overview()?.range;
      if (!range || this.prefilled) {
        return;
      }
      untracked(() => {
        this.form.patchValue({
          startDate: range.start,
          endDate: range.end,
        });
        this.prefilled = true;
      });
    });
  }

  goBack(): void {
    void this.router.navigate(['/dashboard']);
  }

  generate(): void {
    this.localError.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.localError.set('Informe a data inicial e a data final.');
      return;
    }
    const value = this.form.getRawValue();
    if (value.startDate > value.endDate) {
      this.localError.set(
        'A data inicial não pode ser posterior à data final.',
      );
      return;
    }
    if (value.categoryId && value.eventId) {
      this.localError.set('Escolha categoria ou evento, não os dois.');
      return;
    }
    if (value.compare && (!value.compareStart || !value.compareEnd)) {
      this.localError.set('Informe o período de comparação.');
      return;
    }
    if (
      value.compare &&
      value.compareStart > value.compareEnd
    ) {
      this.localError.set(
        'A data inicial da comparação não pode ser posterior à final.',
      );
      return;
    }
    const request: ReportRequest = {
      startDate: value.startDate,
      endDate: value.endDate,
      categoryId: value.categoryId || undefined,
      eventId: value.eventId || undefined,
      comparePeriod:
        value.compare && value.compareStart && value.compareEnd
          ? {
              startDate: value.compareStart,
              endDate: value.compareEnd,
            }
          : undefined,
    };
    this.store.generateReport(request);
  }

  cancel(): void {
    this.store.cancelReport();
  }

  changeParameters(): void {
    document
      .getElementById('report-form')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  closeReport(): void {
    this.goBack();
  }

  onCategoryChange(): void {
    this.form.controls.eventId.setValue('');
  }

  onEventChange(): void {
    this.form.controls.categoryId.setValue('');
  }

  handleErrorAction(action: DashboardErrorAction): void {
    if (action === 'back') {
      this.goBack();
    } else if (action === 'editParams') {
      this.changeParameters();
    } else if (action === 'retry') {
      const code = this.error()?.code;
      if (code === 'DASHBOARD_REPORT_FAILED') {
        this.generate();
      } else if (code?.startsWith('DASHBOARD_REPORT')) {
        this.changeParameters();
      } else {
        this.store.retry();
      }
    } else {
      this.store.retry();
    }
  }

  formatDate(iso: string): string {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: 'America/Sao_Paulo',
    }).format(new Date(iso));
  }

  formatIsoDate(iso: string): string {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeZone: 'UTC',
    }).format(new Date(`${iso}T12:00:00Z`));
  }
}
