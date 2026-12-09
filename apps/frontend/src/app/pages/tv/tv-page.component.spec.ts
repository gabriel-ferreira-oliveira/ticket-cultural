import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import type { MapaPublicoTvDto } from '@repo/utils';
import { TvPageComponent } from './tv-page.component';
import { TvCanvasComponent } from './tv-canvas.component';
import type { TvQuadro } from '../../core/tv/tv-projecao';
import { TvService } from '../../core/tv/tv.service';
import {
  TV_FADE_MS,
  TV_INTERVALO_VISTA_MS,
} from '../../core/tv/tv-playlist';
import { signal } from '@angular/core';

@Component({
  selector: 'app-tv-canvas',
  standalone: true,
  template: '',
})
class TvCanvasStub {
  readonly quadro = input.required<TvQuadro>();
}

const evento = {
  id: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
  titulo: 'Concerto de Inverno',
  descricao: null,
  inicio: '2026-12-07T20:00:00.000Z',
  fim: '2026-12-07T22:00:00.000Z',
  sala: 'Teatro Municipal',
  demo: true,
};

function snapshot(overrides: Partial<MapaPublicoTvDto> = {}): MapaPublicoTvDto {
  return {
    evento,
    assentos: [
      {
        identificacao: 'D6',
        fila: 'D',
        numero: 6,
        tipo: 'SIMPLES',
        disponivel: true,
      },
    ],
    destaques: {
      assentos: [],
      selecaoAtual: [],
      atualizadoEm: '2026-12-07T12:00:00.000Z',
    },
    atualizadoEm: '2026-12-07T12:00:00.000Z',
    ...overrides,
  };
}

function criarServico() {
  const estado = signal<MapaPublicoTvDto | null>(null);
  const conectado = signal(false);
  const erro = signal<string | null>(null);
  return {
    estado,
    conectado,
    erro,
    conectar: vi.fn(),
    desconectar: vi.fn(),
    consultarSnapshot: vi.fn(),
    destacar: vi.fn(),
    limparDestaque: vi.fn(),
  };
}

async function criarPagina(servico: ReturnType<typeof criarServico>) {
  TestBed.overrideComponent(TvPageComponent, {
    remove: { imports: [TvCanvasComponent] },
    add: { imports: [TvCanvasStub] },
  });
  await TestBed.configureTestingModule({
    imports: [TvPageComponent],
    providers: [{ provide: TvService, useValue: servico }],
  }).compileComponents();
  const fixture = TestBed.createComponent(TvPageComponent);
  fixture.detectChanges();
  return fixture;
}

describe('TvPageComponent', () => {
  it('mostra o estado de conexão, a TV do saguão e a logo animada no cabeçalho', async () => {
    const servico = criarServico();
    const fixture = await criarPagina(servico);
    expect(fixture.nativeElement.textContent).toContain('TV do saguão');
    expect(fixture.nativeElement.textContent).toContain('Conectando à TV');
    expect(servico.conectar).toHaveBeenCalled();

    const logoContainer = fixture.nativeElement.querySelector(
      '[data-testid="tv-header-logo"] .tc-logo',
    ) as HTMLElement | null;
    expect(logoContainer).toBeTruthy();
    expect(logoContainer?.getAttribute('data-theme')).toBe('dark');
    expect(logoContainer?.style.getPropertyValue('--tc-bg')).toBe('#0f1524');

    fixture.destroy();
  });

  it('mostra o estado vazio quando não há evento ativo', async () => {
    const servico = criarServico();
    const fixture = await criarPagina(servico);
    servico.estado.set(snapshot({ evento: null, assentos: [] }));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Nenhum evento ativo no momento',
    );
    fixture.destroy();
  });

  it('mostra o evento demo e a seleção do guichê', async () => {
    const servico = criarServico();
    const fixture = await criarPagina(servico);
    servico.estado.set(
      snapshot({
        destaques: {
          assentos: ['D6'],
          selecaoAtual: ['D6'],
          atualizadoEm: '2026-12-07T12:01:00.000Z',
        },
      }),
    );
    servico.conectado.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Concerto de Inverno');
    expect(fixture.nativeElement.textContent).toContain('Demonstração');
    expect(fixture.nativeElement.textContent).toContain(
      'Fileira D · assento 6',
    );
    expect(fixture.nativeElement.textContent).toContain('Em seleção no guichê');
    fixture.destroy();
  });

  it('pinta a união dos destaques e usa a seleção atual na playlist', async () => {
    const servico = criarServico();
    const fixture = await criarPagina(servico);
    servico.estado.set(
      snapshot({
        destaques: {
          assentos: ['D6', 'H32'],
          selecaoAtual: ['D6'],
          atualizadoEm: '2026-12-07T12:01:00.000Z',
        },
      }),
    );
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    expect(componente.selecionados().has('D6')).toBe(true);
    expect(componente.selecionados().has('H32')).toBe(true);
    expect(componente.playlist()).toEqual([
      'mapa_2d',
      'da_poltrona',
      'de_tras',
    ]);
    expect(componente.textoSelecao()).toBe('Fileira D · assento 6');
    fixture.destroy();
  });

  it('ativa o ciclo local de demonstração quando não há destaque', async () => {
    const servico = criarServico();
    const fixture = await criarPagina(servico);
    servico.estado.set(snapshot());
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    expect(componente.demoHabilitado()).toBe(true);
    expect(componente.selecaoAtual()).toEqual(['D6']);
    fixture.destroy();
  });

  it('mantém o ciclo de vistas do assento selecionado por múltiplos ciclos', async () => {
    vi.useFakeTimers();
    try {
      const servico = criarServico();
      const fixture = await criarPagina(servico);
      servico.estado.set(
        snapshot({
          evento: { ...evento, demo: false },
          destaques: {
            assentos: ['D6'],
            selecaoAtual: ['D6'],
            atualizadoEm: '2026-12-07T12:01:00.000Z',
          },
        }),
      );
      fixture.detectChanges();
      const componente = fixture.componentInstance;

      expect(componente.vistaEfetiva()).toBe('mapa_2d');

      vi.advanceTimersByTime(TV_INTERVALO_VISTA_MS + TV_FADE_MS + 50);
      expect(componente.vistaEfetiva()).toBe('da_poltrona');

      vi.advanceTimersByTime(TV_INTERVALO_VISTA_MS + TV_FADE_MS + 50);
      expect(componente.vistaEfetiva()).toBe('de_tras');

      vi.advanceTimersByTime(TV_INTERVALO_VISTA_MS + TV_FADE_MS + 50);
      expect(componente.vistaEfetiva()).toBe('mapa_2d');

      vi.advanceTimersByTime(TV_INTERVALO_VISTA_MS + TV_FADE_MS + 50);
      expect(componente.vistaEfetiva()).toBe('da_poltrona');
      expect(componente.selecionados().has('D6')).toBe(true);

      fixture.destroy();
    } finally {
      vi.useRealTimers();
    }
  });
});
