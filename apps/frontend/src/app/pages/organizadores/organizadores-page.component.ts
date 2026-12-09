import {
  ChangeDetectionStrategy,
  Component,
  inject,
  viewChild,
} from '@angular/core';
import { OrganizadorDto } from '@repo/utils';
import { AuthService } from '../../core/auth/auth.service';
import {
  CrudPageConfig,
  GenericCrudPageComponent,
} from '../../shared/components/crud/generic-crud-page.component';
import { BadgeComponent } from '../../shared/components/ui/badge.component';
import { UiCardMenuComponent } from '../../shared/components/ui/card-menu/ui-card-menu.component';
import { ToastService } from '../../shared/components/ui/toast.service';
import { OrganizadoresService } from './organizadores.service';

@Component({
  selector: 'app-organizadores-page',
  standalone: true,
  imports: [GenericCrudPageComponent, BadgeComponent, UiCardMenuComponent],
  templateUrl: './organizadores-page.component.html',
  styleUrl: './organizadores-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganizadoresPageComponent {
  readonly service = inject(OrganizadoresService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);
  readonly crudPage = viewChild(GenericCrudPageComponent<OrganizadorDto>);

  readonly pageConfig: CrudPageConfig<OrganizadorDto> = {
    title: 'Organizadores',
    subtitle: 'Cadastre e mantenha os organizadores dos eventos.',
    entityLabel: 'Organizador',
    resource: 'organizadores',
    deleteMode: 'soft',
    cardGridClass:
      'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch',
    service: this.service,
    canEditRow: (row) => row.ativo,
    canDeleteRow: (row) => row.ativo,
    extraRowActions: [
      {
        id: 'reativar',
        label: 'Ativar',
        variant: 'outline',
        permission: 'organizadores:activate',
        visible: (row) => !row.ativo,
        disabled: (row) => row.ativo,
        handler: (row) => this.reativar(row),
      },
    ],
    columns: [
      { key: 'nome', label: 'Nome', sortable: true, type: 'text' },
      { key: 'sigla', label: 'Sigla', sortable: true, type: 'text' },
      { key: 'contato', label: 'Contato / telefone', sortable: false, type: 'text' },
      { key: 'email', label: 'E-mail', sortable: true, type: 'text' },
      {
        key: 'ativo',
        label: 'Status',
        sortable: true,
        type: 'boolean',
        booleanLabels: {
          trueLabel: 'Ativo',
          falseLabel: 'Desabilitado',
          trueVariant: 'success',
          falseVariant: 'secondary',
        },
      },
    ],
  };

  selecionarMode(mode: 'ativos' | 'desabilitados'): void {
    this.service.mode.set(mode);
    this.crudPage()?.refreshTable();
  }

  obterSelo(organizador: OrganizadorDto): string {
    const sigla = organizador.sigla?.trim();
    if (sigla) {
      return sigla.slice(0, 6).toUpperCase();
    }
    return organizador.nome
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((parte) => parte[0] ?? '')
      .join('')
      .toUpperCase();
  }

  reativar(row: OrganizadorDto): void {
    this.service.reativar(row.id, row.version).subscribe({
      next: () => {
        this.toast.success('Organizador ativado com sucesso!');
        this.crudPage()?.refreshTable();
      },
      error: () => this.toast.error('Não foi possível ativar o organizador.'),
    });
  }
}
