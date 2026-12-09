import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Observable } from 'rxjs';
import { CrudFormSchemaDto } from '@repo/utils';
import {
  UI_DIALOG_DATA,
  UiCdkDialogRef,
} from '../ui/dialog/ui-dialog.types';
import { UiDialogService } from '../ui/dialog/ui-dialog.service';
import type { UnsavedChangesAware } from '../ui/dialog/unsaved-changes';
import { GenericCrudFormComponent } from './generic-crud-form.component';

export interface GenericCrudFormModalData {
  title: string;
  subtitle?: string;
  schema: CrudFormSchemaDto;
  initialData?: Record<string, unknown> | null;
  submitHandler: (payload: Record<string, unknown>) => Observable<unknown>;
}

@Component({
  selector: 'app-generic-crud-form-modal',
  standalone: true,
  imports: [GenericCrudFormComponent],
  templateUrl: './generic-crud-form-modal.component.html',
  styleUrl: './generic-crud-form-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GenericCrudFormModalComponent implements UnsavedChangesAware {
  readonly data = inject<GenericCrudFormModalData>(UI_DIALOG_DATA);
  private readonly dialogRef = inject<UiCdkDialogRef<unknown>>(UiCdkDialogRef);
  private readonly dialogService = inject(UiDialogService);
  readonly formComp = viewChild(GenericCrudFormComponent);

  readonly submitting = signal<boolean>(false);

  hasUnsavedChanges(): boolean {
    return !this.submitting() && Boolean(this.formComp()?.form.dirty);
  }

  onSave(payload: Record<string, unknown>): void {
    this.submitting.set(true);
    this.data.submitHandler(payload).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.dialogRef.close(res ?? true);
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.formComp()?.applyBackendError(err);
      },
    });
  }

  onCancel(): void {
    if (!this.hasUnsavedChanges()) {
      this.dialogRef.close(undefined);
      return;
    }
    this.dialogService.confirmDiscardChanges().subscribe((confirmed) => {
      if (confirmed) {
        this.dialogRef.close(undefined);
      }
    });
  }
}

