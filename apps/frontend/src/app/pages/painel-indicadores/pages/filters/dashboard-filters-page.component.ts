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
import { Router, RouterLink } from '@angular/router';
import type {
  AgeBand,
  ComparisonItemInput,
  ComparisonKind,
  DashboardFilter,
  ProtectedCount,
} from '@repo/utils';
import { AuthService } from '../../../../core/auth/auth.service';
import { ButtonComponent } from '../../../../shared/components/ui/button.component';
import { UiDateInputComponent } from '../../../../shared/components/ui/date-input.component';
import {
  isoParaDataBr,
  isValidIsoDate,
} from '../../../../shared/utils/date-br.util';
import { AGE_BAND_LABELS } from '../../dashboard-labels';
import {
  DashboardErrorAction,
  DashboardStore,
} from '../../dashboard-store.service';
import { DashboardFilterFormComponent } from '../../components/dashboard-filter-form/dashboard-filter-form.component';
import { ErrorStateComponent } from '../../components/error-state/error-state.component';

@Component({
  selector: 'app-dashboard-filters-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ButtonComponent,
    UiDateInputComponent,
    DashboardFilterFormComponent,
    ErrorStateComponent,
  ],
  templateUrl: './dashboard-filters-page.component.html',
  styleUrl: './dashboard-filters-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardFiltersPage {
  readonly store = inject(DashboardStore);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly allowed = computed(
    () =>
      this.auth.rolesLoaded() && this.auth.hasRole('dashboard:read'),
  );
  readonly error = this.store.error;
  readonly options = this.store.options;
  readonly filter = this.store.filter;
  readonly eventsPage = this.store.eventsPage;
  readonly comparison = this.store.comparison;
  readonly loading = this.store.loading;
  readonly kind = signal<ComparisonKind>('EVENTS');
  readonly selectedEvents = signal<Set<string>>(new Set());
  readonly selectedCategories = signal<Set<string>>(new Set());
  readonly selectedPeriods = signal<ComparisonItemInput[]>([]);
  readonly periodStart = signal('');
  readonly periodEnd = signal('');
  readonly selectionNotice = signal<string | null>(null);
  readonly page = signal(1);
  readonly sortBy = signal('startsAt');
  readonly sortDir = signal<'asc' | 'desc'>('desc');

  readonly comparisonKinds: { kind: ComparisonKind; label: string }[] = [
    { kind: 'EVENTS', label: 'Eventos' },
    { kind: 'CATEGORIES', label: 'Categorias' },
    { kind: 'PERIODS', label: 'Períodos' },
  ];

  readonly selectedCount = computed(() => {
    if (this.kind() === 'EVENTS') {
      return this.selectedEvents().size;
    }
    if (this.kind() === 'CATEGORIES') {
      return this.selectedCategories().size;
    }
    return this.selectedPeriods().length;
  });
  readonly canCompare = computed(
    () => this.selectedCount() >= 2 && this.selectedCount() <= 5,
  );
  readonly eventItems = computed(
    () => this.eventsPage()?.items ?? this.store.overview()?.events ?? [],
  );
  readonly totalPages = computed(() =>
    Math.max(
      1,
      Math.ceil(
        (this.eventsPage()?.total ?? 0) / (this.eventsPage()?.limit ?? 20),
      ),
    ),
  );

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
  }

  goBack(): void {
    void this.router.navigate(['/dashboard']);
  }

  openEvent(eventId: string): void {
    void this.router.navigate(['/dashboard/eventos', eventId]);
  }

  applyFilters(filter: DashboardFilter): void {
    this.page.set(1);
    this.store.applyFilters(filter);
    this.store.loadEvents(1, this.sortBy(), this.sortDir());
  }

  clearFilters(): void {
    this.page.set(1);
    this.store.clearFilters();
    this.store.loadEvents(1, this.sortBy(), this.sortDir());
  }

  changeKind(kind: ComparisonKind): void {
    this.kind.set(kind);
    this.selectedEvents.set(new Set());
    this.selectedCategories.set(new Set());
    this.selectedPeriods.set([]);
    this.selectionNotice.set(null);
    this.store.comparison.set(null);
  }

  onKindKeydown(event: KeyboardEvent, index: number): void {
    const last = this.comparisonKinds.length - 1;
    let next = index;
    if (event.key === 'ArrowRight') {
      next = index === last ? 0 : index + 1;
    } else if (event.key === 'ArrowLeft') {
      next = index === 0 ? last : index - 1;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = last;
    } else {
      return;
    }
    event.preventDefault();
    const kind = this.comparisonKinds[next].kind;
    this.changeKind(kind);
    const parent = (event.currentTarget as HTMLElement).parentElement;
    const buttons = parent?.querySelectorAll<HTMLElement>('[role="tab"]');
    buttons?.[next]?.focus();
  }

  toggleEvent(eventId: string, checked: boolean): void {
    this.toggleSet('EVENTS', eventId, checked);
  }

  toggleCategory(categoryId: string, checked: boolean): void {
    this.toggleSet('CATEGORIES', categoryId, checked);
  }

  isEventSelected(eventId: string): boolean {
    return this.selectedEvents().has(eventId);
  }

  isCategorySelected(categoryId: string): boolean {
    return this.selectedCategories().has(categoryId);
  }

  onEventCheck(event: Event, eventId: string): void {
    this.toggleEvent(
      eventId,
      (event.target as HTMLInputElement).checked,
    );
  }

  onCategoryCheck(event: Event, categoryId: string): void {
    this.toggleCategory(
      categoryId,
      (event.target as HTMLInputElement).checked,
    );
  }

  onPeriodStart(event: Event): void {
    this.periodStart.set((event.target as HTMLInputElement).value);
  }

  onPeriodEnd(event: Event): void {
    this.periodEnd.set((event.target as HTMLInputElement).value);
  }

  addPeriod(): void {
    const start = this.periodStart();
    const end = this.periodEnd();
    if (!isValidIsoDate(start) || !isValidIsoDate(end) || start > end) {
      this.selectionNotice.set('Informe um período válido (dd/mm/aaaa) para comparar.');
      return;
    }
    if (
      this.selectedPeriods().some(
        (item) => item.startDate === start && item.endDate === end,
      )
    ) {
      this.selectionNotice.set('Esse período já foi selecionado.');
      return;
    }
    if (this.selectedPeriods().length >= 5) {
      this.selectionNotice.set('Selecione no máximo 5 itens para comparar.');
      return;
    }
    this.selectedPeriods.update((items) => [
      ...items,
      {
        startDate: start,
        endDate: end,
        label: `${isoParaDataBr(start)} a ${isoParaDataBr(end)}`,
      },
    ]);
    this.periodStart.set('');
    this.periodEnd.set('');
    this.selectionNotice.set(null);
  }

  removePeriod(index: number): void {
    this.selectedPeriods.update((items) =>
      items.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  compare(): void {
    if (!this.canCompare()) {
      this.selectionNotice.set(
        'Selecione de dois a cinco itens do mesmo tipo para comparar.',
      );
      return;
    }
    let items: ComparisonItemInput[];
    if (this.kind() === 'EVENTS') {
      items = [...this.selectedEvents()].map((id) => ({ id }));
    } else if (this.kind() === 'CATEGORIES') {
      items = [...this.selectedCategories()].map((id) => ({ id }));
    } else {
      items = this.selectedPeriods();
    }
    this.store.compare(this.kind(), items);
  }

  sort(field: string): void {
    if (this.sortBy() === field) {
      this.sortDir.update((value) => (value === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortBy.set(field);
      this.sortDir.set(field === 'name' ? 'asc' : 'desc');
    }
    this.page.set(1);
    this.store.loadEvents(1, this.sortBy(), this.sortDir());
  }

  changePage(delta: number): void {
    const next = Math.min(
      this.totalPages(),
      Math.max(1, this.page() + delta),
    );
    if (next === this.page()) {
      return;
    }
    this.page.set(next);
    this.store.loadEvents(next, this.sortBy(), this.sortDir());
  }

  handleErrorAction(action: DashboardErrorAction): void {
    if (action === 'back') {
      this.goBack();
    } else if (action === 'clearFilters') {
      this.clearFilters();
    } else {
      this.store.retry();
    }
  }

  formatDate(iso: string): string {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      timeZone: 'America/Sao_Paulo',
    }).format(new Date(iso));
  }

  formatPercent(value: number | null | undefined): string {
    return value === null || value === undefined
      ? '—'
      : `${value.toFixed(1).replace('.', ',')}%`;
  }

  formatProtected(value: ProtectedCount | null | undefined): string {
    if (!value?.suppressed) {
      return String(value?.value ?? 0);
    }
    return value.reason === 'COMPLEMENTARY' ? 'suprimido' : 'menos de 5';
  }

  ageBandLabel(value: AgeBand | null): string {
    return value ? AGE_BAND_LABELS[value] : '—';
  }

  comparisonKindLabel(kind: ComparisonKind): string {
    if (kind === 'EVENTS') {
      return 'eventos';
    }
    if (kind === 'CATEGORIES') {
      return 'categorias';
    }
    return 'períodos';
  }

  private toggleSet(
    kind: 'EVENTS' | 'CATEGORIES',
    id: string,
    checked: boolean,
  ): void {
    const signalRef =
      kind === 'EVENTS' ? this.selectedEvents : this.selectedCategories;
    const current = signalRef();
    if (checked && current.size >= 5 && !current.has(id)) {
      this.selectionNotice.set('Selecione no máximo 5 itens para comparar.');
      return;
    }
    const next = new Set(current);
    if (checked) {
      next.add(id);
    } else {
      next.delete(id);
    }
    signalRef.set(next);
    this.selectionNotice.set(null);
  }
}
