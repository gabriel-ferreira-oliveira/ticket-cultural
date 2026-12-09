import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  TemplateRef,
  Type,
  computed,
  contentChild,
  inject,
  input,
  signal,
} from '@angular/core';
import { CrudResourceMetaDto } from '@repo/utils';
import { AuthService } from '../../../core/auth/auth.service';
import {
  CrudFilterItem,
  GenericCrudService,
} from '../../../core/crud/generic-crud.service';
import { FormErrorHandlerService } from '../../../core/errors/form-error-handler.service';
import { ButtonComponent } from '../ui/button.component';
import type { CardMenuItem } from '../ui/card-menu/ui-card-menu.component';
import { UiDialogService } from '../ui/dialog/ui-dialog.service';
import { ToastService } from '../ui/toast.service';
import {
  CrudTableDataSource,
  TableColumnDef,
  TableRowAction,
} from './crud-table-data-source';
import {
  GenericCrudFormModalComponent,
  GenericCrudFormModalData,
} from './generic-crud-form-modal.component';
import { SmartFilterBarComponent } from './smart-filter-bar.component';
import { UiDataTableComponent } from './ui-data-table.component';
import { UiPaginatorComponent } from './ui-paginator.component';

export interface CrudPageHeaderAction {
  id: string;
  label: string;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  permission?: string;
  handler: () => void;
}

export interface CrudCardContext<E> {
  $implicit: E;
  menuItems: CardMenuItem[];
  canEdit: boolean;
  canDelete: boolean;
  edit: () => void;
  remove: () => void;
}

export interface CrudPageConfig<
  E extends { id: string; version?: number } = { id: string; version?: number },
> {
  title: string;
  subtitle?: string;
  entityLabel: string;
  resource: string;
  displayField?: string;
  deleteMode?: 'soft' | 'hard';
  service: GenericCrudService<E>;
  columns: TableColumnDef<E>[];
  extraRowActions?: TableRowAction<E>[];
  headerActions?: CrudPageHeaderAction[];
  /** Oculta o botão padrão de criação (ex.: quando a criação tem uma rota própria). */
  showCreateButton?: boolean;
  /** Classes Tailwind da grade quando um #cardTemplate é projetado. */
  cardGridClass?: string;
  customModalComponent?: Type<unknown>;
  isRowReadOnly?: (row: E) => boolean;
  canEditRow?: (row: E) => boolean;
  canDeleteRow?: (row: E) => boolean;
  disabledRowTooltip?: string;
}

@Component({
  selector: 'app-generic-crud-page',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    ButtonComponent,
    SmartFilterBarComponent,
    UiDataTableComponent,
    UiPaginatorComponent,
  ],
  templateUrl: './generic-crud-page.component.html',
  styleUrl: './generic-crud-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GenericCrudPageComponent<
  E extends { id: string; version?: number } = { id: string; version?: number },
> implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly dialogService = inject(UiDialogService);
  private readonly toastService = inject(ToastService);
  private readonly errorHandler = inject(FormErrorHandlerService);

  readonly config = input.required<CrudPageConfig<E>>();
  readonly cardTemplate =
    contentChild<TemplateRef<CrudCardContext<E>>>('cardTemplate');
  readonly meta = signal<CrudResourceMetaDto | null>(null);
  readonly dataSource = signal<CrudTableDataSource<E>>(
    null as unknown as CrudTableDataSource<E>,
  );

  readonly paginatorDataSource = computed(
    () =>
      this.dataSource() as unknown as CrudTableDataSource<{
        id: string;
        version?: number;
      }>,
  );

  readonly canCreate = computed(() => {
    const cfg = this.config();
    return this.authService.hasRole(`${cfg.resource}:create`);
  });

  readonly showCreateButton = computed(
    () => this.config().showCreateButton !== false,
  );

  readonly createButtonLabel = computed(() => {
    const label = this.config().entityLabel;
    const isFeminine = label.endsWith('a') || label.endsWith('ão');
    return `${isFeminine ? 'Nova' : 'Novo'} ${label}`;
  });

  readonly visibleHeaderActions = computed(() => {
    const actions = this.config()?.headerActions ?? [];
    return actions.filter(
      (action) =>
        !action.permission || this.authService.hasRole(action.permission),
    );
  });

  ngOnInit(): void {
    const cfg = this.config();
    if (cfg) {
      this.initPage(cfg);
    }
  }

  private initPage(cfg: CrudPageConfig<E>): void {
    const standardActions: TableRowAction<E>[] = [
      ...(cfg.extraRowActions ?? []),
      {
        id: 'edit',
        label: 'Editar',
        variant: 'outline',
        permission: `${cfg.resource}:update`,
        disabled: cfg.canEditRow
          ? (row) => {
              if (cfg.isRowReadOnly && cfg.isRowReadOnly(row)) {
                return false;
              }
              return !cfg.canEditRow!(row);
            }
          : undefined,
        disabledTooltip:
          cfg.disabledRowTooltip || 'Este registro não pode ser editado',
        handler: (row) => this.openEditModal(row),
      },
      {
        id: 'delete',
        label: 'Excluir',
        variant: 'destructive',
        permission: `${cfg.resource}:delete`,
        disabled: cfg.canDeleteRow
          ? (row) => !cfg.canDeleteRow!(row)
          : undefined,
        disabledTooltip:
          cfg.disabledRowTooltip || 'Este registro não pode ser excluído',
        handler: (row) => this.confirmDelete(row),
      },
    ];

    const ds = new CrudTableDataSource<E>({
      service: cfg.service,
      columns: cfg.columns,
      actions: standardActions,
    });

    this.dataSource.set(ds);
    ds.refresh();

    cfg.service.getMeta().subscribe({
      next: (metaDto) => {
        this.meta.set(metaDto);
      },
      error: () => {
        // Error handled by interceptor
      },
    });
  }

  readonly cardGridClass = computed(
    () =>
      this.config().cardGridClass ??
      'grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch',
  );

  getCardContext(row: E): CrudCardContext<E> {
    const actions = this.dataSource().actions();
    const visibleActions = actions.filter((action) => {
      if (action.permission && !this.authService.hasRole(action.permission)) {
        return false;
      }
      if (action.visible && !action.visible(row)) {
        return false;
      }
      return true;
    });

    const menuItems: CardMenuItem[] = visibleActions.map((action) => {
      const disabled = action.disabled ? action.disabled(row) : false;
      const label =
        typeof action.label === 'function' ? action.label(row) : action.label;
      return {
        id: action.id,
        label,
        variant: action.variant === 'destructive' ? 'destructive' : 'default',
        disabled,
        disabledTooltip: action.disabledTooltip,
        handler: () => action.handler(row),
      };
    });

    const editAction = visibleActions.find((a) => a.id === 'edit');
    const deleteAction = visibleActions.find((a) => a.id === 'delete');

    return {
      $implicit: row,
      menuItems,
      canEdit: Boolean(editAction && !(editAction.disabled?.(row) ?? false)),
      canDelete: Boolean(
        deleteAction && !(deleteAction.disabled?.(row) ?? false),
      ),
      edit: () => this.openEditModal(row),
      remove: () => this.confirmDelete(row),
    };
  }

  refreshTable(): void {
    this.dataSource()?.refresh();
  }

  onFilterChange(filters: CrudFilterItem[]): void {
    this.dataSource().setFilters(filters);
  }

  openCreateModal(): void {
    const cfg = this.config();
    if (cfg.customModalComponent) {
      const ref = this.dialogService.open<boolean, Record<string, unknown>>(
        cfg.customModalComponent,
        {
          width: '720px',
          data: {
            mode: 'create',
            initialData: null,
            readOnly: false,
            entityLabel: cfg.entityLabel,
            service: cfg.service,
          },
        },
      );

      ref.closed.subscribe((saved) => {
        if (saved) {
          this.toastService.success(`${cfg.entityLabel} criado(a) com sucesso!`);
          this.refreshTable();
        }
      });
      return;
    }

    const currentMeta = this.meta();
    if (!currentMeta) {
      return;
    }

    const ref = this.dialogService.open<boolean, GenericCrudFormModalData>(
      GenericCrudFormModalComponent,
      {
        width: '540px',
        data: {
          title: this.createButtonLabel(),
          subtitle: `Preencha os dados para cadastrar ${cfg.entityLabel.toLowerCase()}.`,
          schema: currentMeta.createForm,
          initialData: null,
          submitHandler: (payload) => cfg.service.create(payload),
        },
      },
    );

    ref.closed.subscribe((saved) => {
      if (saved) {
        this.toastService.success(`${cfg.entityLabel} criado(a) com sucesso!`);
        this.refreshTable();
      }
    });
  }

  openEditModal(row: E): void {
    const cfg = this.config();
    const isReadOnly = cfg.isRowReadOnly ? cfg.isRowReadOnly(row) : false;

    cfg.service.findOne(row.id).subscribe({
      next: (freshEntity) => {
        if (cfg.customModalComponent) {
          const ref = this.dialogService.open<boolean, Record<string, unknown>>(
            cfg.customModalComponent,
            {
              width: '720px',
              data: {
                mode: 'edit',
                initialData: freshEntity,
                readOnly: isReadOnly,
                entityLabel: cfg.entityLabel,
                service: cfg.service,
              },
            },
          );

          ref.closed.subscribe((saved) => {
            if (saved) {
              this.toastService.success(
                `${cfg.entityLabel} atualizado(a) com sucesso!`,
              );
              this.refreshTable();
            }
          });
          return;
        }

        const currentMeta = this.meta();
        if (!currentMeta) {
          return;
        }

        const ref = this.dialogService.open<boolean, GenericCrudFormModalData>(
          GenericCrudFormModalComponent,
          {
            width: '540px',
            data: {
              title: `Editar ${cfg.entityLabel}`,
              subtitle: `Atualize as informações do registro selecionado.`,
              schema: currentMeta.updateForm,
              initialData: freshEntity as unknown as Record<string, unknown>,
              submitHandler: (payload) => cfg.service.update(row.id, payload),
            },
          },
        );

        ref.closed.subscribe((saved) => {
          if (saved) {
            this.toastService.success(
              `${cfg.entityLabel} atualizado(a) com sucesso!`,
            );
            this.refreshTable();
          }
        });
      },
      error: (err: unknown) => {
        this.errorHandler.handleNonFormError(err);
      },
    });
  }

  confirmDelete(row: E): void {
    const cfg = this.config();
    const record = row as Record<string, unknown>;
    const displayValue = record[cfg.displayField ?? 'nome'];
    const displayName =
      typeof displayValue === 'string'
        ? `"${displayValue}"`
        : 'este registro';
    const message =
      cfg.deleteMode === 'soft'
        ? `Tem certeza que deseja excluir ${displayName}? O registro será marcado como excluído e deixará de aparecer nas listagens.`
        : `Tem certeza que deseja excluir ${displayName}? Esta ação não poderá ser desfeita.`;

    this.dialogService
      .confirm({
        title: `Excluir ${cfg.entityLabel}`,
        message,
        confirmText: 'Excluir',
        cancelText: 'Cancelar',
        variant: 'destructive',
      })
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }
        cfg.service.remove(row.id, row.version).subscribe({
          next: () => {
            this.toastService.success(
              `${cfg.entityLabel} excluído(a) com sucesso!`,
            );
            this.refreshTable();
          },
          error: (err: unknown) => {
            this.errorHandler.handleNonFormError(err);
          },
        });
      });
  }
}

