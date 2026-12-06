import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs/operators';
import type {
  AgeBand,
  AgeDistribution,
  LocationDistribution,
  ProtectedCount,
  TipoAssento,
} from '@repo/utils';
import { AuthService } from '../../../../core/auth/auth.service';
import { ButtonComponent } from '../../../../shared/components/ui/button.component';
import { AGE_BAND_LABELS } from '../../dashboard-labels';
import {
  DashboardErrorAction,
  DashboardStore,
} from '../../dashboard-store.service';
import { DistributionBarsComponent } from '../../components/distribution-bars/distribution-bars.component';
import { ErrorStateComponent } from '../../components/error-state/error-state.component';
import { KpiCardComponent } from '../../components/kpi-card/kpi-card.component';

@Component({
  selector: 'app-dashboard-event-detail-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ButtonComponent,
    KpiCardComponent,
    DistributionBarsComponent,
    ErrorStateComponent,
  ],
  templateUrl: './dashboard-event-detail-page.component.html',
  styleUrl: './dashboard-event-detail-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardEventDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly store = inject(DashboardStore);
  readonly auth = inject(AuthService);
  private readonly eventId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('eventId'))),
    { initialValue: this.route.snapshot.paramMap.get('eventId') },
  );

  readonly detail = this.store.eventDetail;
  readonly error = this.store.error;
  readonly loading = this.store.loading;
  readonly allowed = computed(
    () =>
      this.auth.rolesLoaded() && this.auth.hasRole('dashboard:read'),
  );

  readonly ageItems = computed(() =>
    this.toAgeItems(this.detail()?.ageDistribution),
  );
  readonly locationItems = computed(() =>
    this.toLocationItems(this.detail()?.locationDistribution),
  );

  constructor() {
    effect(() => {
      const eventId = this.eventId();
      if (!this.allowed() || !eventId) {
        return;
      }
      untracked(() => {
        this.store.eventDetail.set(null);
        this.store.loadEventDetail(eventId);
      });
    });
  }

  back(): void {
    void this.router.navigate(['/dashboard']);
  }

  handleErrorAction(action: DashboardErrorAction): void {
    if (action === 'back' || action === 'clearFilters') {
      this.back();
      return;
    }
    this.store.retry();
  }

  formatDate(iso: string | undefined): string {
    if (!iso) {
      return '—';
    }
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'America/Sao_Paulo',
    }).format(new Date(iso));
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

  seatTypeLabel(value: TipoAssento): string {
    if (value === 'SIMPLES') {
      return 'Simples';
    }
    if (value === 'DUPLO') {
      return 'Duplo';
    }
    return 'Espaço para cadeirante';
  }

  private toAgeItems(
    distribution: AgeDistribution | undefined,
  ): { label: string; count: ProtectedCount }[] {
    return (distribution?.items ?? []).map((item) => ({
      label: AGE_BAND_LABELS[item.ageBand],
      count: item.count,
    }));
  }

  private toLocationItems(
    distribution: LocationDistribution | undefined,
  ): { label: string; count: ProtectedCount }[] {
    return (distribution?.items ?? []).map((item) => ({
      label:
        item.neighborhood === 'NOT_INFORMED'
          ? 'Não informado'
          : item.postalCode
            ? `${item.neighborhood} (${item.postalCode})`
            : item.neighborhood,
      count: item.count,
    }));
  }
}
