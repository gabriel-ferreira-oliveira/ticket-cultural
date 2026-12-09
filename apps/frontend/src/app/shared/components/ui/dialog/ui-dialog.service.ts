import { Injectable, Type, inject } from '@angular/core';
import { Dialog } from '@angular/cdk/dialog';
import { Observable, filter, map, merge, takeUntil } from 'rxjs';
import {
  UiConfirmOptions,
  UiDialogConfig,
  UiDialogRef,
} from './ui-dialog.types';
import { UiConfirmDialogComponent } from './ui-confirm-dialog.component';
import {
  UNSAVED_CHANGES_CONFIRM,
  hasComponentUnsavedChanges,
} from './unsaved-changes';

@Injectable({
  providedIn: 'root',
})
export class UiDialogService {
  private readonly dialog = inject(Dialog);

  open<TResult = unknown, TData = unknown>(
    component: Type<unknown>,
    config?: UiDialogConfig<TData>,
  ): UiDialogRef<TResult> {
    const customPanelClasses = Array.isArray(config?.panelClass)
      ? config.panelClass
      : config?.panelClass
        ? [config.panelClass]
        : [];

    const shouldInterceptDismiss =
      component !== UiConfirmDialogComponent &&
      config?.disableClose !== true &&
      config?.guardUnsavedChanges !== false;

    const cdkRef = this.dialog.open<TResult, TData>(component, {
      data: config?.data,
      width: config?.width,
      maxWidth: config?.maxWidth ?? '95vw',
      disableClose: shouldInterceptDismiss
        ? true
        : (config?.disableClose ?? false),
      panelClass: [
        'ui-dialog-panel',
        'bg-card',
        'text-foreground',
        'border',
        'border-border',
        'rounded-2xl',
        'shadow-xl',
        ...customPanelClasses,
      ],
      backdropClass: ['bg-background/60', 'backdrop-blur-xs'],
    });

    if (shouldInterceptDismiss && cdkRef.backdropClick && cdkRef.keydownEvents) {
      let confirmingClose = false;
      const dismissAttempt$ = merge(
        cdkRef.backdropClick,
        cdkRef.keydownEvents.pipe(
          filter((event) => event.key === 'Escape'),
        ),
      );

      dismissAttempt$
        .pipe(takeUntil(cdkRef.closed))
        .subscribe(() => {
          if (confirmingClose) {
            return;
          }
          if (!hasComponentUnsavedChanges(cdkRef.componentInstance)) {
            cdkRef.close(undefined);
            return;
          }
          confirmingClose = true;
          this.confirmDiscardChanges().subscribe((confirmed) => {
            confirmingClose = false;
            if (confirmed) {
              cdkRef.close(undefined);
            }
          });
        });
    }

    return {
      closed: cdkRef.closed,
      close: (result?: TResult) => cdkRef.close(result),
    };
  }

  confirm(options: UiConfirmOptions): Observable<boolean> {
    const ref = this.open<boolean, UiConfirmOptions>(UiConfirmDialogComponent, {
      data: {
        title: options.title,
        message: options.message,
        confirmText: options.confirmText ?? 'Confirmar',
        cancelText: options.cancelText ?? 'Cancelar',
        variant: options.variant ?? 'default',
        hideCancel: options.hideCancel ?? false,
      },
      width: '440px',
    });

    return ref.closed.pipe(map((confirmed) => confirmed === true));
  }

  confirmDiscardChanges(): Observable<boolean> {
    return this.confirm(UNSAVED_CHANGES_CONFIRM);
  }
}
