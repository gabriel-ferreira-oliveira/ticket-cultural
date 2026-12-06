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
  rotacao: 12,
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
    const grupos = host.querySelectorAll('g.assento');
    expect(grupos).toHaveLength(2);
    expect(grupos[0].getAttribute('transform')).not.toContain('rotate');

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
    expect(component.preenchimento(assentos[0])).toBe('#f3e6d2');
    expect(component.preenchimento(assentos[1])).toBe('url(#padrao-manutencao)');
    expect(component.borda(assentos[1])).toBe('#a33a32');
  });

  it('emite a fileira ao acionar o rótulo lateral', async () => {
    await setup(new Set());
    const emit = vi.fn();
    component.rowSelect.subscribe(emit);

    const host = fixture.nativeElement as HTMLElement;
    host.querySelector('g.mapa-fileira')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(emit).toHaveBeenCalledWith('A');
  });

  it('mostra o tooltip do assento destacado', async () => {
    await setup(new Set());
    const host = fixture.nativeElement as HTMLElement;

    host.querySelector('g.assento')?.dispatchEvent(new Event('pointerenter', { bubbles: true }));
    fixture.detectChanges();

    expect(host.querySelector('.mapa-ferramenta')?.textContent).toContain('Fileira A · assento 1');
  });

  it('mantém ícones de cadeirante e estrela dentro do assento', async () => {
    await TestBed.configureTestingModule({
      imports: [AssentoMapaComponent],
    }).compileComponents();

    const cadeirante: AssentoMapaView = {
      layout: {
        ...layoutA1,
        numero: 5,
        tipo: 'CADEIRANTE',
        preferencial: true,
      },
      assentoId: 'assento-cadeirante',
      situacao: 'DISPONIVEL',
      bloqueioId: null,
    };
    const fixtureLocal = TestBed.createComponent(AssentoMapaComponent);
    fixtureLocal.componentRef.setInput('assentos', [cadeirante]);
    fixtureLocal.componentRef.setInput('selecionados', new Set());
    fixtureLocal.detectChanges();

    const host = fixtureLocal.nativeElement as HTMLElement;
    const assento = host.querySelector('g.assento');
    const icone = assento?.querySelector('g[aria-hidden="true"]');
    const estrela = assento?.querySelector('path[aria-hidden="true"]');

    expect(assento?.getAttribute('transform')).not.toContain('rotate');
    expect(icone?.getAttribute('transform')).toContain('scale(0.625)');
    expect(estrela?.getAttribute('transform')).toContain('translate(4 -12)');
  });
});
