import { describe, expect, it, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { LayoutAssentoDto } from '@repo/utils';
import type { AssentoMapaView } from './assento-mapa.component';
import { AssentoPlantaComponent } from './assento-planta.component';

function criarAssento(
  fila: string,
  numero: number,
  setor: LayoutAssentoDto['setor'],
  tipo: LayoutAssentoDto['tipo'] = 'SIMPLES',
): AssentoMapaView {
  return {
    layout: {
      fila,
      numero,
      tipo,
      preferencial: false,
      setor,
      x: 999,
      y: 999,
      rotacao: 0,
      exibirNoMapa: true,
    },
    assentoId: `assento-${fila}-${numero}`,
    situacao: 'DISPONIVEL',
    bloqueioId: null,
  };
}

const assentos = [
  criarAssento('A', 1, 'ESQUERDO'),
  criarAssento('A', 2, 'CENTRAL', 'DUPLO'),
  criarAssento('A', 3, 'DIREITO', 'CADEIRANTE'),
];

describe('AssentoPlantaComponent', () => {
  let fixture: ComponentFixture<AssentoPlantaComponent>;
  let component: AssentoPlantaComponent;

  const setup = async (): Promise<void> => {
    await TestBed.configureTestingModule({
      imports: [AssentoPlantaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AssentoPlantaComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('assentos', assentos);
    fixture.componentRef.setInput('selecionados', new Set(['assento-A-1']));
    fixture.detectChanges();
  };

  it('desenha a planta com rotação e sem números dentro das poltronas', async () => {
    await setup();
    const host = fixture.nativeElement as HTMLElement;
    const grupos = host.querySelectorAll('g.assento');

    expect(grupos).toHaveLength(3);
    expect(grupos[0].getAttribute('transform')).toContain('rotate(');
    expect(grupos[0].querySelectorAll('text')).toHaveLength(0);
    expect(host.querySelector('.planta-fileira')).toBeTruthy();
    expect(host.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 740 920');
  });

  it('emite o clique com Shift e mantém o rótulo acessível', async () => {
    await setup();
    const emit = vi.fn();
    component.seatClick.subscribe(emit);
    const host = fixture.nativeElement as HTMLElement;
    const grupo = host.querySelector('g.assento');

    expect(grupo?.getAttribute('aria-label')).toContain('Fileira A · assento 1');

    grupo?.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));

    expect(emit).toHaveBeenCalledWith({
      assento: assentos[0],
      shift: true,
    });
  });

  it('atenua somente as poltronas que não casam com o filtro', async () => {
    await setup();
    fixture.componentRef.setInput('filtroIdentificacao', 'A2');
    fixture.detectChanges();

    const grupos = fixture.nativeElement.querySelectorAll('g.assento');
    expect(grupos[0].classList.contains('assento--atenuado')).toBe(true);
    expect(grupos[1].classList.contains('assento--atenuado')).toBe(false);
    expect(grupos[2].classList.contains('assento--atenuado')).toBe(true);
  });

  it('marca seleção, duplo e cadeirante com classes próprias', async () => {
    await setup();
    const grupos = fixture.nativeElement.querySelectorAll('g.assento');

    expect(grupos[0].classList.contains('assento--selecionado')).toBe(true);
    expect(grupos[1].classList.contains('assento--duplo')).toBe(true);
    expect(grupos[2].classList.contains('assento--cadeirante')).toBe(true);
    expect(
      grupos[1].querySelector('.assento-almofada')?.getAttribute('width'),
    ).toBe('24');
    expect(fixture.nativeElement.querySelector('.m-wc')).toBeTruthy();
  });
});
