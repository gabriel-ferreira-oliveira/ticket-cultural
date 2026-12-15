import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
  INGRESSO_ROLES,
  MOTIVOS_REIMPRESSAO,
  mascararCpfUltimos3,
  type IngressoDto,
  type MotivoReimpressao,
} from '@repo/utils';
import {
  GenericCrudPageComponent,
  type CrudPageConfig,
} from '../../shared/components/crud/generic-crud-page.component';
import type {
  TableColumnDef,
  TableRowAction,
} from '../../shared/components/crud/crud-table-data-source';
import { AuthService } from '../../core/auth/auth.service';
import type { GenericCrudService } from '../../core/crud/generic-crud.service';
import { BadgeComponent } from '../../shared/components/ui/badge.component';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import {
  type CardMenuItem,
  UiCardMenuComponent,
} from '../../shared/components/ui/card-menu/ui-card-menu.component';
import { ToastService } from '../../shared/components/ui/toast.service';
import { focusElementWithAttention } from '../../shared/utils/form-focus.util';
import { IngressosService } from './ingressos.service';

const MESES_CURTOS = [
  'JAN',
  'FEV',
  'MAR',
  'ABR',
  'MAI',
  'JUN',
  'JUL',
  'AGO',
  'SET',
  'OUT',
  'NOV',
  'DEZ',
];

function pad2(valor: number): string {
  return String(valor).padStart(2, '0');
}

const MOTIVO_LABEL: Record<MotivoReimpressao, string> = {
  PERDA_DANO: 'Perda ou dano',
  FALHA_IMPRESSAO: 'Falha de impressão',
  VIA_ERRADA: 'Entrega de via errada',
};

@Component({
  selector: 'app-ingressos-page',
  standalone: true,
  imports: [
    GenericCrudPageComponent,
    BadgeComponent,
    ButtonComponent,
    UiCardMenuComponent,
  ],
  templateUrl: './ingressos-page.component.html',
  styleUrl: './ingressos-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IngressosPageComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly toast = inject(ToastService);
  private readonly ingressosService = inject(IngressosService);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly crudPage = viewChild(GenericCrudPageComponent);

  private readonly queryParams = this.route
    ? toSignal(this.route.queryParamMap, {
        initialValue: this.route.snapshot.queryParamMap,
      })
    : signal(null);

  readonly eventoIdFiltro = computed(
    () => this.queryParams()?.get('eventoId')?.trim() || null,
  );
  readonly voltarParaBilheteria = computed(
    () =>
      this.queryParams()?.get('voltar') === 'bilheteria' ||
      Boolean(this.eventoIdFiltro()),
  );
  private ultimoEventoFiltrado: string | null = null;

  constructor() {
    effect(() => {
      const ds = this.crudPage()?.dataSource();
      const eventoId = this.eventoIdFiltro();
      if (!ds) {
        return;
      }
      if (eventoId && this.ultimoEventoFiltrado !== eventoId) {
        this.ultimoEventoFiltrado = eventoId;
        ds.setFilters([{ field: 'eventoId', operator: 'eq', value: eventoId }]);
      } else if (!eventoId && this.ultimoEventoFiltrado !== null) {
        this.ultimoEventoFiltrado = null;
        ds.setFilters([]);
      }
    });
  }

  readonly motivos = MOTIVOS_REIMPRESSAO.map((motivo) => ({
    value: motivo,
    label: MOTIVO_LABEL[motivo],
  }));

  readonly reimprimirIngresso = signal<IngressoDto | null>(null);
  readonly reimprimirMotivo = signal<MotivoReimpressao>('PERDA_DANO');
  readonly cancelarIngresso = signal<IngressoDto | null>(null);
  readonly cancelarMotivo = signal('');
  readonly salvando = signal(false);
  readonly erro = signal<string | null>(null);

  readonly pageConfig: CrudPageConfig<IngressoDto> = {
    title: 'Ingressos',
    subtitle:
      'Reservas emitidas, reimpressões, cancelamentos e troca de assento.',
    entityLabel: 'Ingresso',
    resource: 'ingressos',
    cardGridClass: 'grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch',
    service: this.ingressosService as unknown as GenericCrudService<IngressoDto>,
    showCreateButton: false,
    canEditRow: () => false,
    canDeleteRow: () => false,
    headerActions: [
      {
        id: 'nova-reserva',
        label: 'Nova reserva',
        variant: 'default',
        permission: INGRESSO_ROLES.emit,
        handler: () => this.voltarBilheteria(),
      },
    ],
    columns: [
      { key: 'numero', label: 'Número', sortable: true, type: 'text' },
      { key: 'eventoTitulo', label: 'Evento', type: 'text' },
      { key: 'eventoInicio', label: 'Início', type: 'datetime' },
      { key: 'titularNome', label: 'Titular', sortable: true, type: 'text' },
      {
        key: 'titularCpf',
        label: 'CPF',
        type: 'text',
        formatter: (row) => mascararCpfUltimos3(row.titularCpf),
      },
      {
        key: 'assentosIdentificacao',
        label: 'Assentos',
        type: 'badges',
        badgeExtractor: (row) =>
          row.assentosIdentificacao.map((label) => ({
            label,
            variant: 'secondary' as const,
          })),
      },
      {
        key: 'dependentesNomes',
        label: 'Dependentes',
        type: 'badges',
        badgeExtractor: (row) =>
          row.dependentesNomes.map((label) => ({
            label,
            variant: 'outline' as const,
          })),
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        type: 'badges',
        badgeExtractor: (row) => [
          {
            label: row.status === 'VALIDO' ? 'Válido' : 'Cancelado',
            variant:
              row.status === 'VALIDO'
                ? ('success' as const)
                : ('destructive' as const),
          },
        ],
      },
      { key: 'viasImpressas', label: 'Vias', type: 'text' },
      { key: 'emitidoEm', label: 'Emitido em', sortable: true, type: 'datetime' },
    ] satisfies TableColumnDef<IngressoDto>[],
    extraRowActions: [
      {
        id: 'reimprimir',
        label: 'Reimprimir',
        variant: 'outline',
        permission: INGRESSO_ROLES.reprint,
        visible: (row) => row.status === 'VALIDO',
        handler: (row) => this.abrirReimprimir(row),
      },
      {
        id: 'cancelar',
        label: 'Cancelar',
        variant: 'destructive',
        permission: INGRESSO_ROLES.cancel,
        visible: (row) => row.status === 'VALIDO',
        handler: (row) => this.abrirCancelar(row),
      },
      {
        id: 'trocar',
        label: 'Trocar assento',
        variant: 'outline',
        permission: INGRESSO_ROLES.exchange,
        visible: (row) => row.status === 'VALIDO',
        handler: (row) =>
          void this.router.navigate([
            '/ingressos',
            row.id,
            'trocar-assento',
          ]),
      },
    ] satisfies TableRowAction<IngressoDto>[],
  };

  readonly roleReprint = INGRESSO_ROLES.reprint;

  voltarBilheteria(): void {
    const eventoId = this.eventoIdFiltro();
    if (eventoId) {
      void this.router.navigate(['/ingressos/emitir'], {
        queryParams: { eventoId },
      });
      return;
    }
    void this.router.navigate(['/ingressos/emitir']);
  }

  limparFiltroEvento(): void {
    void this.router.navigate(['/ingressos']);
  }

  obterMenuSecundario(menuItems: CardMenuItem[]): CardMenuItem[] {
    return menuItems.filter(
      (item) =>
        item.id !== 'reimprimir' &&
        item.id !== 'edit' &&
        item.id !== 'delete',
    );
  }

  mascararCpf(ingresso: IngressoDto): string {
    return mascararCpfUltimos3(ingresso.titularCpf);
  }

  formatarDataHoraEvento(iso: string): { diaMes: string; hora: string } {
    const data = new Date(iso);
    if (Number.isNaN(data.getTime())) {
      return { diaMes: '--', hora: '--:--' };
    }
    return {
      diaMes: `${pad2(data.getDate())} ${MESES_CURTOS[data.getMonth()] ?? '---'}`,
      hora: `${pad2(data.getHours())}:${pad2(data.getMinutes())}`,
    };
  }

  formatarEmitidoEm(iso: string): string {
    const data = new Date(iso);
    if (Number.isNaN(data.getTime())) {
      return '—';
    }
    return `${pad2(data.getDate())}/${pad2(data.getMonth() + 1)} · ${pad2(data.getHours())}:${pad2(data.getMinutes())}`;
  }

  abrirReimprimir(ingresso: IngressoDto): void {
    this.erro.set(null);
    this.reimprimirMotivo.set('PERDA_DANO');
    this.reimprimirIngresso.set(ingresso);
  }

  fecharReimprimir(): void {
    this.reimprimirIngresso.set(null);
    this.erro.set(null);
  }

  alterarMotivoReimpressao(event: Event): void {
    const valor = (event.target as HTMLSelectElement)
      .value as MotivoReimpressao;
    this.reimprimirMotivo.set(valor);
  }

  confirmarReimpressao(): void {
    const ingresso = this.reimprimirIngresso();
    if (!ingresso) return;

    this.salvando.set(true);
    this.erro.set(null);
    this.ingressosService
      .reimprimir(ingresso.id, {
        motivo: this.reimprimirMotivo(),
        version: ingresso.version,
      })
      .subscribe({
        next: () => {
          this.salvando.set(false);
          this.reimprimirIngresso.set(null);
          this.toast.success('Via reimpressa com sucesso!');
          void this.router.navigate(
            ['/ingressos', ingresso.id, 'comprovante'],
            { queryParams: { imprimir: 1 } },
          );
        },
        error: (erro: unknown) => {
          this.salvando.set(false);
          this.erro.set(this.mensagemErro(erro));
        },
      });
  }

  abrirCancelar(ingresso: IngressoDto): void {
    this.erro.set(null);
    this.cancelarMotivo.set('');
    this.cancelarIngresso.set(ingresso);
  }

  fecharCancelar(): void {
    this.cancelarIngresso.set(null);
    this.erro.set(null);
  }

  alterarMotivoCancelamento(event: Event): void {
    this.cancelarMotivo.set((event.target as HTMLTextAreaElement).value);
  }

  confirmarCancelamento(): void {
    const ingresso = this.cancelarIngresso();
    const motivo = this.cancelarMotivo().trim();
    if (!ingresso) return;
    if (!motivo) {
      this.erro.set('Informe o motivo do cancelamento');
      const textarea = this.elementRef.nativeElement.querySelector<HTMLElement>(
        '[data-testid="cancelar-motivo-input"]',
      );
      if (textarea) {
        focusElementWithAttention(textarea, textarea);
      }
      return;
    }

    this.salvando.set(true);
    this.erro.set(null);
    this.ingressosService
      .cancelar(ingresso.id, { motivo, version: ingresso.version })
      .subscribe({
        next: () => {
          this.salvando.set(false);
          this.cancelarIngresso.set(null);
          this.toast.success('Ingresso cancelado com sucesso!');
          this.crudPage()?.dataSource()?.refresh();
        },
        error: (erro: unknown) => {
          this.salvando.set(false);
          this.erro.set(this.mensagemErro(erro));
        },
      });
  }

  private mensagemErro(erro: unknown): string {
    if (erro instanceof HttpErrorResponse) {
      const body = erro.error as { message?: string } | null;
      return body?.message ?? 'Não foi possível concluir a operação';
    }
    return 'Não foi possível concluir a operação';
  }
}
