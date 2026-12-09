import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, isObservable, of } from 'rxjs';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import { unsavedChangesGuard } from './unsaved-changes.guard';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

describe('unsavedChangesGuard', () => {
  const confirmDiscardChanges = vi.fn();

  beforeEach(() => {
    confirmDiscardChanges.mockReset();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: UiDialogService,
          useValue: { confirmDiscardChanges },
        },
      ],
    });
  });

  it('permite sair imediatamente quando não há alterações não salvas', () => {
    const result = TestBed.runInInjectionContext(() =>
      unsavedChangesGuard(
        { hasUnsavedChanges: () => false },
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
        {} as RouterStateSnapshot,
      ),
    );

    expect(result).toBe(true);
    expect(confirmDiscardChanges).not.toHaveBeenCalled();
  });

  it('pede confirmação quando há alterações não salvas', async () => {
    confirmDiscardChanges.mockReturnValue(of(false));

    const result = TestBed.runInInjectionContext(() =>
      unsavedChangesGuard(
        { hasUnsavedChanges: () => true },
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
        {} as RouterStateSnapshot,
      ),
    );

    expect(confirmDiscardChanges).toHaveBeenCalledTimes(1);
    expect(isObservable(result)).toBe(true);
    if (isObservable(result)) {
      await expect(firstValueFrom(result)).resolves.toBe(false);
    }
  });
});
