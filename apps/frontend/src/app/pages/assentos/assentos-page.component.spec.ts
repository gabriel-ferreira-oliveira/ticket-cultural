import { describe, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import type { AssentoDto, BloqueioDto, LayoutAssentoDto, MapaDoEventoDto } from '@repo/utils';
import { AuthService } from '../../core/auth/auth.service';
import { FormErrorHandlerService } from '../../core/errors/form-error-handler.service';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import { ToastService } from '../../shared/components/ui/toast.service';
import { AssentosService } from './assentos.service';
import { EventosService } from './eventos.service';
import { AssentosPageComponent } from './assentos-page.component';

const assentoA1: AssentoDto = {
  id: 'assento-a1',
  fila: 'A',
  numero: 1,
  identificacao: 'A1',
  tipo: 'SIMPLES',
  preferencial: false,
  version: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ultimoUsuarioId: null,
};

const assentoA2: AssentoDto = {
  ...assentoA1,
  id: 'assento-a2',
  numero: 2,
  identificacao: 'A2',
  tipo: 'DUPLO',
};

const assentoImp: AssentoDto = {
  ...assentoA1,
  id: 'assento-imp1',
  fila: 'IMP',
  numero: 1,
  identificacao: 'IMP1',
};

const bloqueioA2: BloqueioDto = {
  id: 'bloqueio-1',
  assentoId: 'assento-a2',
  eventoId: null,
  motivo: 'MANUTENCAO',
  abrangencia: 'TODOS',
  observacao: null,
  usuarioId: 1,
  bloqueadoEm: '2026-01-02T10:00:00.000Z',
  desbloqueadoEm: null,
  usuarioDesbloqueioId: null,
  version: 1,
};

const layout: LayoutAssentoDto[] = [
  {
    fila: 'A',
    numero: 1,
    tipo: 'SIMPLES',
    preferencial: false,
    setor: 'ESQUERDO',
    x: 80,
    y: 150,
    rotacao: 0,
    exibirNoMapa: true,
  },
  {
    fila: 'A',
    numero: 2,
    tipo: 'DUPLO',
    preferencial: false,
    setor: 'ESQUERDO',
    x: 112,
    y: 150,
    rotacao: 0,
    exibirNoMapa: true,
  },
  {
    fila: 'IMP',
    numero: 1,
    tipo: 'SIMPLES',
    preferencial: false,
    setor: 'IMPRENSA',
    x: null,
    y: null,
    rotacao: 0,
    exibirNoMapa: false,
  },
];

const mapa: MapaDoEventoDto = {
  eventoId: 'evento-1',
  assentos: [
    {
      assentoId: 'assento-a1',
      fila: 'A',
      numero: 1,
      identificacao: 'A1',
      tipo: 'SIMPLES',
      preferencial: false,
      situacao: 'DISPONIVEL',
      bloqueioId: null,
    },
    {
      assentoId: 'assento-a2',
      fila: 'A',
      numero: 2,
      identificacao: 'A2',
      tipo: 'DUPLO',
      preferencial: false,
      situacao: 'BLOQUEADO_MANUTENCAO',
      bloqueioId: 'bloqueio-1',
    },
  ],
};

describe('AssentosPageComponent', () => {
  let fixture: ComponentFixture<AssentosPageComponent>;
  let component: AssentosPageComponent;
  let assentosServiceMock: {
    listar: ReturnType<typeof vi.fn>;
    listarBloqueios: ReturnType<typeof vi.fn>;
    consultarMapa: ReturnType<typeof vi.fn>;
    consultarLayout: ReturnType<typeof vi.fn>;
    detalhar: ReturnType<typeof vi.fn>;
  };

  const setup = async (
    roles: string[],
    routeContext?: { eventoId?: string; voltar?: string },
  ): Promise<void> => {
    assentosServiceMock = {
      listar: vi.fn().mockReturnValue(
        of({
          items: [assentoA1, assentoA2, assentoImp],
          total: 3,
          page: 1,
          limit: 100,
        }),
      ),
      listarBloqueios: vi.fn().mockReturnValue(
        of({
          items: [bloqueioA2],
          total: 1,
          page: 1,
          limit: 100,
        }),
      ),
      consultarMapa: vi.fn().mockReturnValue(of(mapa)),
      consultarLayout: vi.fn().mockReturnValue(of(layout)),
      detalhar: vi.fn(),
    };

    const paramMap = convertToParamMap(
      routeContext?.eventoId ? { eventoId: routeContext.eventoId } : {},
    );
    const queryParamMap = convertToParamMap(
      routeContext?.voltar ? { voltar: routeContext.voltar } : {},
    );

    await TestBed.configureTestingModule({
      imports: [AssentosPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        ...(routeContext
          ? [
              {
                provide: ActivatedRoute,
                useValue: {
                  snapshot: { paramMap, queryParamMap },
                  paramMap: of(paramMap),
                  queryParamMap: of(queryParamMap),
                },
              },
            ]
          : []),
        {
          provide: AssentosService,
          useValue: assentosServiceMock,
        },
        {
          provide: EventosService,
          useValue: {
            buscarPorId: vi.fn().mockReturnValue(
              of({
                id: 'evento-1',
                nome: 'Quarta Cultural',
                inicio: '2026-12-29T19:00:00',
                organizadorSigla: 'CDC',
              }),
            ),
            listarFuturos: vi.fn().mockReturnValue(
              of([
                {
                  id: 'evento-1',
                  nome: 'Espetáculo de Teste',
                  inicio: '2026-12-20T19:00:00.000Z',
                },
              ]),
            ),
          },
        },
        {
          provide: AuthService,
          useValue: {
            hasRole: vi.fn((role: string) => roles.includes(role)),
            isAuth: vi.fn().mockReturnValue(true),
          },
        },
        {
          provide: UiDialogService,
          useValue: {
            open: vi.fn().mockReturnValue({ closed: of(false) }),
            confirm: vi.fn(),
          },
        },
        {
          provide: ToastService,
          useValue: {
            success: vi.fn(),
            error: vi.fn(),
            info: vi.fn(),
            warning: vi.fn(),
          },
        },
        {
          provide: FormErrorHandlerService,
          useValue: {
            classifyError: vi.fn((error: unknown) => ({
              level: 'business',
              message: String(error),
              fieldErrors: [],
            })),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AssentosPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
  };

  const todasAsRoles = [
    'assentos:read',
    'assentos:create',
    'assentos:update',
    'bloqueios:read',
    'bloqueios:create',
    'bloqueios:update',
    'bloqueios:unlock',
  ];

  it('carrega catálogo, calcula totais e exibe IMP na lista', async () => {
    await setup(todasAsRoles);
    expect(component.total()).toBe(3);
    expect(component.totalSimples()).toBe(2);
    expect(component.totalDuplos()).toBe(1);
    expect(component.totalCadeirantes()).toBe(0);

    component.onVisualizacaoChange('lista');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('IMP1');
    expect(host.textContent).toContain('A1');
  });

  it('não oferece remoção de assento', async () => {
    await setup(todasAsRoles);
    const host = fixture.nativeElement as HTMLElement;
    const botoes = Array.from(host.querySelectorAll('button'));
    const remover = botoes.find((botao) =>
      /remover|excluir|deletar/i.test(botao.textContent ?? ''),
    );
    expect(remover).toBeUndefined();
  });

  it('filtra por identificação e tipo no catálogo carregado', async () => {
    await setup(todasAsRoles);
    component.onFiltroIdentificacaoInput({
      target: { value: 'imp' },
    } as unknown as Event);
    expect(component.assentosFiltrados().map((item) => item.identificacao)).toEqual(['IMP1']);

    component.limparFiltros();
    component.onFiltroTipoChange({
      target: { value: 'DUPLO' },
    } as unknown as Event);
    expect(component.assentosFiltrados().map((item) => item.identificacao)).toEqual(['A2']);
  });

  it('associa bloqueios aos assentos e seleciona assento disponível no mapa', async () => {
    await setup(todasAsRoles);
    expect(component.bloqueioPorAssento().get('assento-a2')?.id).toBe('bloqueio-1');

    component.eventoId.set('evento-1');
    await component.carregarMapa();
    expect(component.assentosMapa()).toHaveLength(2);
    expect(component.assentosMapa().map((item) => item.layout.fila)).not.toContain('IMP');

    const a1 = component
      .assentosMapa()
      .find((item) => item.layout.fila === 'A' && item.layout.numero === 1);
    const a2 = component
      .assentosMapa()
      .find((item) => item.layout.fila === 'A' && item.layout.numero === 2);
    expect(a1).toBeDefined();
    expect(a2).toBeDefined();

    component.aoClicarAssentoMapa(a1!);
    expect(component.estaSelecionado('assento-a1')).toBe(true);
    component.aoClicarAssentoMapa(a2!);
    expect(component.estaSelecionado('assento-a2')).toBe(false);
  });

  it('funcionário somente leitura não vê ações de cadastro', async () => {
    await setup(['assentos:read', 'bloqueios:read']);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).not.toContain('Novo assento');
    expect(host.textContent).not.toContain('Cadastrar sequência');
  });

  it('controla o zoom do mapa entre 60% e 140%', async () => {
    await setup(todasAsRoles);
    expect(component.zoomPercent()).toBe(100);

    component.diminuirZoom();
    expect(component.zoomPercent()).toBe(90);

    for (let i = 0; i < 5; i += 1) {
      component.diminuirZoom();
    }
    expect(component.zoom()).toBe(0.6);

    component.ajustarZoom();
    expect(component.zoom()).toBe(1);

    for (let i = 0; i < 5; i += 1) {
      component.aumentarZoom();
    }
    expect(component.zoom()).toBe(1.4);
    component.aumentarZoom();
    expect(component.zoom()).toBe(1.4);
  });

  it('gira o mapa em 90 graus e responde ao atalho R', async () => {
    await setup(todasAsRoles);
    expect(component.rotacaoMapa()).toBe(0);

    component.girarMapa();
    expect(component.rotacaoMapa()).toBe(90);
    component.girarMapa();
    component.girarMapa();
    expect(component.rotacaoMapa()).toBe(270);
    component.girarMapa();
    expect(component.rotacaoMapa()).toBe(0);

    const preventDefault = vi.fn();
    component.onAtalhoRotacao({
      key: 'r',
      preventDefault,
      target: document.body,
    } as unknown as KeyboardEvent);
    expect(component.rotacaoMapa()).toBe(90);
    expect(preventDefault).toHaveBeenCalled();

    component.onAtalhoRotacao({
      key: 'r',
      preventDefault,
      target: document.createElement('input'),
    } as unknown as KeyboardEvent);
    expect(component.rotacaoMapa()).toBe(90);
  });

  it('seleciona os assentos disponíveis ao acionar a fileira', async () => {
    await setup(todasAsRoles);
    component.eventoId.set('evento-1');
    await component.carregarMapa();

    component.aoSelecionarFileira('A');
    expect(component.selecionados().has('assento-a1')).toBe(true);
    expect(component.selecionados().has('assento-a2')).toBe(false);

    component.aoSelecionarFileira('A');
    expect(component.selecionados().size).toBe(0);
  });

  it('no modo evento trava no evento da rota, oculta cadastro físico e permite remover assento individual', async () => {
    await setup(todasAsRoles, { eventoId: 'evento-1', voltar: 'bilheteria' });
    const host = fixture.nativeElement as HTMLElement;

    expect(component.modo()).toBe('evento');
    expect(host.querySelector('select#assentos-evento')).toBeNull();
    expect(host.querySelector('[data-testid="assentos-etiqueta-evento"]')?.textContent).toContain(
      'Quarta Cultural',
    );
    expect(host.querySelector('[data-testid="assentos-voltar"]')?.textContent).toContain(
      'Voltar para bilheteria',
    );
    expect(host.textContent).not.toContain('Novo assento');
    expect(host.textContent).not.toContain('Cadastrar em sequência');

    component.toggleSelecao('assento-a1');
    expect(component.estaSelecionado('assento-a1')).toBe(true);
    component.removerDaSelecao('assento-a1');
    expect(component.estaSelecionado('assento-a1')).toBe(false);
  });

  it('no modo evento impede alterar bloqueio físico global e exibe orientação', async () => {
    await setup(todasAsRoles, { eventoId: 'evento-1' });
    const toast = TestBed.inject(ToastService);
    const a2 = component
      .assentosMapa()
      .find((item) => item.layout.fila === 'A' && item.layout.numero === 2);

    component.aoClicarAssentoMapa(a2!);
    expect(toast.info).toHaveBeenCalledWith(
      'Bloqueio físico global — gerenciado em Estrutura do Teatro.',
    );
  });
});
