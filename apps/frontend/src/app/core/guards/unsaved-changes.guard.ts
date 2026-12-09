import { inject } from '@angular/core';
import type { CanDeactivateFn } from '@angular/router';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import {
  hasComponentUnsavedChanges,
  type UnsavedChangesAware,
} from '../../shared/components/ui/dialog/unsaved-changes';

export const unsavedChangesGuard: CanDeactivateFn<UnsavedChangesAware> = (
  component,
) => {
  if (!hasComponentUnsavedChanges(component)) {
    return true;
  }
  return inject(UiDialogService).confirmDiscardChanges();
};
