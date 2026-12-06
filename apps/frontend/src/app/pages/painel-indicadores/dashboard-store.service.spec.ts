import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  DashboardOverview,
  DashboardProfile,
  DashboardSettingsDto,
} from '@repo/utils';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../shared/components/ui/toast.service';
import { DashboardApi } from './dashboard-api.service';
import { DashboardStore } from './dashboard-store.service';

const settings: DashboardSettingsDto = {
  defaultPeriodPreset: 'SIX_MONTHS',
  retention: { value: 12, unit: 'MONTH' },
  version: 1,
  updatedAt: '2026-11-30T12:00:00.000Z',
};

describe('DashboardStore', () => {
  let store: DashboardStore;
  let overview$: Subject<DashboardOverview>;
  let profile$: Subject<DashboardProfile>;
  let filterOptionsMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    overview$ = new Subject<DashboardOverview>();
    profile$ = new Subject<DashboardProfile>();
    filterOptionsMock = vi.fn(() =>
      of({ categories: [], neighborhoods: [], postalCodes: [] }),
    );
    const api = {
      settings: vi.fn(() => of(settings)),
      filterOptions: filterOptionsMock,
      overview: vi.fn(() => overview$),
      profile: vi.fn(() => profile$),
      accessibility: vi.fn(() => new Subject()),
      retention: vi.fn(() => new Subject()),
      events: vi.fn(() =>
        of({ items: [], total: 0, page: 1, limit: 20 }),
      ),
    } as unknown as DashboardApi;
    const auth = {
      hasRole: vi.fn(() => true),
    } as unknown as AuthService;
    const toast = {
      success: vi.fn(),
      error: vi.fn(),
    } as unknown as ToastService;

    TestBed.configureTestingModule({
      providers: [
        DashboardStore,
        { provide: DashboardApi, useValue: api },
        { provide: AuthService, useValue: auth },
        { provide: ToastService, useValue: toast },
      ],
    });
    store = TestBed.inject(DashboardStore);
  });

  it('mantém o carregamento ativo enquanto houver requisições concorrentes', () => {
    store.initialize();
    expect(store.loading()).toBe(true);

    store.setActiveView('profile');
    expect(store.loading()).toBe(true);

    overview$.next({} as DashboardOverview);
    overview$.complete();
    expect(store.loading()).toBe(true);

    profile$.next({} as DashboardProfile);
    profile$.complete();
    expect(store.loading()).toBe(false);
  });

  it('sinaliza falha e recupera as opções de filtro', () => {
    filterOptionsMock.mockReturnValueOnce(throwError(() => new Error('falha')));
    store.reloadOptions();
    expect(store.optionsFailed()).toBe(true);

    store.reloadOptions();
    expect(store.optionsFailed()).toBe(false);
    expect(store.options()).not.toBeNull();
  });
});
