import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import type { MapaPublicoTvDto } from '@repo/utils';
import { TvGuicheDemoComponent } from './tv-guiche-demo.component';
import { TvService } from '../../core/tv/tv.service';
import { ToastService } from '../../shared/components/ui/toast.service';

const evento = {
  id: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
  titulo: 'Concerto de Inverno',
  descricao: null,
  inicio: '2026-12-07T20:00:00.000Z',
  fim: '2026-12-07T22:00:00.000Z',
  sala: 'Teatro Municipal',
  demo: true,
};

const snapshot: MapaPublicoTvDto = {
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
};

function criarTv() {
  return {
    consultarSnapshot: vi.fn(() => of(snapshot)),
    destacar: vi.fn(() => of(undefined)),
    limparDestaque: vi.fn(() => of(undefined)),
    estado: vi.fn(),
    conectado: vi.fn(),
    erro: vi.fn(),
    conectar: vi.fn(),
    desconectar: vi.fn(),
  };
}

function criarToast() {
  return {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  };
}

async function criarPagina(tv: ReturnType<typeof criarTv>, toast: ReturnType<typeof criarToast>) {
  await TestBed.configureTestingModule({
    imports: [TvGuicheDemoComponent],
    providers: [
      { provide: TvService, useValue: tv },
      { provide: ToastService, useValue: toast },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(TvGuicheDemoComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

describe('TvGuicheDemoComponent', () => {
  it('carrega o evento demo e mostra os casos', async () => {
    const tv = criarTv();
    const toast = criarToast();
    const fixture = await criarPagina(tv, toast);
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Concerto de Inverno');
    expect(texto).toContain('Demonstração');
    expect(texto).toContain('D6 · 1 assento');
    expect(texto).toContain('G18–G20 · grupo de 3');
    fixture.destroy();
  });

  it('publica D6 e ativa a renovação', async () => {
    const tv = criarTv();
    const toast = criarToast();
    const fixture = await criarPagina(tv, toast);
    const botoes = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    const d6 = botoes.find((botao) => botao.textContent?.includes('D6'));
    expect(d6).toBeTruthy();
    d6?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(tv.destacar).toHaveBeenCalledWith(evento.id, ['D6']);
    expect(fixture.componentInstance.destaqueAtivo()).toEqual(['D6']);
    expect(fixture.componentInstance.renovando()).toBe(true);
    expect(toast.success).toHaveBeenCalled();
    fixture.destroy();
  });

  it('limpa o destaque', async () => {
    const tv = criarTv();
    const toast = criarToast();
    const fixture = await criarPagina(tv, toast);
    fixture.componentInstance.destaqueAtivo.set(['D6']);
    fixture.detectChanges();
    await fixture.componentInstance.limpar();
    fixture.detectChanges();

    expect(tv.limparDestaque).toHaveBeenCalledWith(evento.id);
    expect(fixture.componentInstance.destaqueAtivo()).toEqual([]);
    expect(toast.info).toHaveBeenCalled();
    fixture.destroy();
  });

  it('mostra o erro de conflito ao publicar', async () => {
    const tv = criarTv();
    tv.destacar.mockReturnValue(
      throwError(() => ({
        error: { message: 'Assento indisponível para destaque' },
      })),
    );
    const toast = criarToast();
    const fixture = await criarPagina(tv, toast);
    await fixture.componentInstance.publicar(['D6']);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Assento indisponível para destaque',
    );
    expect(fixture.componentInstance.renovando()).toBe(false);
    expect(toast.error).toHaveBeenCalled();
    fixture.destroy();
  });
});
