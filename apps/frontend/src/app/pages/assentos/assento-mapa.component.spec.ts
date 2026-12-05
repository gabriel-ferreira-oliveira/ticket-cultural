import { describe, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { LayoutAssentoDto } from '@repo/utils';
import { AssentoMapaComponent } from './assento-mapa.component';
import type { AssentoMapaView } from './assento-mapa.component';

const layoutA1: LayoutAssentoDto = {
  fila: 'A',
  numero: 1,
  tipo: 'SIMPLES',
  preferencial: false,
  setor: 'ESQUERDO',
  x: 80,
  y: 150,
  rotacao: 0,
  exibirNoMapa: true,
};

const assentos: AssentoMapaView[] = [
  {
    layout: layoutA1,
    assentoId: 'assento-1',
    situacao: 'DISPONIVEL',
    bloqueioId: null,
  },
  {
    layout: { ...layoutA1, numero: 2, x: 112 },
    assentoId: 'assento-2',
    situacao: 'BLOQUEADO_MANUTENCAO',
    bloqueioId: 'bloqueio-1',
  },
];

describe('AssentoMapaComponent', () => {
  let fixture: ComponentFixture<AssentoMapaComponent>;
  let component: AssentoMapaComponent;

  const setup = async (selecionados: ReadonlySet<string>): Promise<void> => {
    await TestBed.configureTestingModule({
      imports: [AssentoMapaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AssentoMapaComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('assentos', assentos);
    fixture.componentRef.setInput('selecionados', selecionados);
    fixture.detectChanges();
  };

  it('renderiza os assentos e emite clique com shift', async () => {
    await setup(new Set(['assento-1']));
    const emit = vi.fn();
    component.seatClick.subscribe(emit);

    const host = fixture.nativeElement as HTMLElement;
    const grupos = host.querySelectorAll('g[role="button"]');
    expect(grupos).toHaveLength(2);

    const clique = new MouseEvent('click', { bubbles: true, shiftKey: true });
    grupos[0].dispatchEvent(clique);

    expect(emit).toHaveBeenCalledWith({
      assento: assentos[0],
      shift: true,
    });
  });

  it('destaca o assento selecionado e diferencia os estados', async () => {
    await setup(new Set(['assento-1']));

    expect(component.estaSelecionado(assentos[0])).toBe(true);
    expect(component.preenchimento(assentos[0])).toBe('#3b5bdb');
    expect(component.preenchimento(assentos[1])).toBe('#fef3c7');
    expect(component.borda(assentos[1])).toBe('#d97706');
  });
});
