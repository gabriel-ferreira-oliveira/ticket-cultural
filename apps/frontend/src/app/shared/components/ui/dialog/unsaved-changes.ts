import type { UiConfirmOptions } from './ui-dialog.types';

export interface UnsavedChangesAware {
  hasUnsavedChanges(): boolean;
}

export const UNSAVED_CHANGES_CONFIRM: UiConfirmOptions = {
  title: 'Descartar alterações?',
  message:
    'Você tem dados preenchidos que não foram salvos. Deseja realmente sair?',
  confirmText: 'Sair sem salvar',
  cancelText: 'Continuar editando',
  variant: 'destructive',
};

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function hasComponentUnsavedChanges(instance: unknown): boolean {
  if (!isObjectRecord(instance)) {
    return false;
  }

  const checkMethod = instance['hasUnsavedChanges'];
  if (typeof checkMethod === 'function') {
    return Boolean((checkMethod as () => unknown).call(instance));
  }

  const form = instance['form'];
  if (isObjectRecord(form) && typeof form['dirty'] === 'boolean') {
    return form['dirty'];
  }

  const formComp = instance['formComp'];
  if (typeof formComp === 'function') {
    const child = (formComp as () => unknown).call(instance);
    if (
      isObjectRecord(child) &&
      isObjectRecord(child['form']) &&
      typeof child['form']['dirty'] === 'boolean'
    ) {
      return child['form']['dirty'];
    }
  }

  return false;
}
