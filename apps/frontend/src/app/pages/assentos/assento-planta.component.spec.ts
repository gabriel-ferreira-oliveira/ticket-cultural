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

  const buscar = (fila: string, numero: number): SVGGElement | null =>
    (fixture.nativeElement as HTMLElement).querySelector(
      `[data-assento="${fila}:${numero}"]`,
    );

  it('desenha números, tags das fileiras e rotação das poltronas', async () => {
    await setup();
    const host = fixture.nativeElement as HTMLElement;
    const a1 = buscar('A', 1);
    const a2 = buscar('A', 2);
    const a3 = buscar('A', 3);

    expect(host.querySelectorAll('g.assento')).toHaveLength(3);
    expect(a1?.getAttribute('transform')).toContain('rotate(9.2)');
    expect(a1?.querySelector('.assento-numero')?.textContent?.trim()).toBe('1');
    expect(a1?.querySelector('.assento-numero')?.getAttribute('x')).toBe('-2');
    expect(a1?.querySelector('.assento-numero')?.getAttribute('y')).toBe('3.4');
    expect(a1?.querySelector('.assento-numero')?.getAttribute('transform')).toContain(
      'rotate(-9.2 -2 0)',
    );
    expect(a2?.querySelector('.assento-numero')?.textContent?.trim()).toBe('2');
    expect(a2?.querySelector('.assento-almofada')?.getAttribute('width')).toBe('14');
    expect(a2?.querySelector('.assento-almofada')?.getAttribute('height')).toBe('35');
    expect(a3?.querySelector('.assento-numero')).toBeNull();
    expect(a3?.querySelector('.assento-icone')).toBeTruthy();
    expect(host.querySelectorAll('.planta-fileira')).toHaveLength(1);
    expect(host.querySelectorAll('.planta-fileira text')).toHaveLength(3);
    expect(host.querySelectorAll('.planta-fileira-tag')).toHaveLength(3);
    expect(host.querySelector('.planta-fileira-tag')?.getAttribute('width')).toBe('22');
    expect(host.querySelector('.planta-fileira-tag')?.getAttribute('height')).toBe('22');
    expect(host.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 640 960');
  });

  it('rotaciona o mapa sem mudar a rotação da poltrona e mantém o texto reto', async () => {
    await setup();
    fixture.componentRef.setInput('rotacaoMapa', 90);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const a1 = buscar('A', 1);
    const a2 = buscar('A', 2);

    expect(host.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 960 640');
    expect(host.querySelector('.planta-conteudo')?.getAttribute('transform')).toBe(
      'translate(960 0) rotate(90)',
    );
    expect(a1?.getAttribute('transform')).toContain('rotate(9.2)');
    expect(a1?.querySelector('.assento-numero')?.getAttribute('transform')).toContain(
      'rotate(-99.2 -2 0)',
    );
    expect(a2?.querySelector('.assento-numero')?.getAttribute('transform')).toContain(
      'rotate(-90.0 -2 0)',
    );
    expect(a2?.querySelector('.assento-almofada')?.getAttribute('height')).toBe('35');
    expect(host.querySelector('.planta-fileira > g')?.getAttribute('transform')).toContain(
      'rotate(-90',
    );
    expect(host.querySelector('svg g text')?.getAttribute('transform')).toContain(
      'rotate(-90 70 470)',
    );
  });

  it('emite o clique com Shift e mantém o rótulo acessível', async () => {
    await setup();
    const emit = vi.fn();
    component.seatClick.subscribe(emit);
    const grupo = buscar('A', 1);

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

    expect(buscar('A', 1)?.classList.contains('assento--atenuado')).toBe(true);
    expect(buscar('A', 2)?.classList.contains('assento--atenuado')).toBe(false);
    expect(buscar('A', 3)?.classList.contains('assento--atenuado')).toBe(true);
  });

  it('marca seleção, duplo e cadeirante com classes próprias', async () => {
    await setup();
    const a1 = buscar('A', 1);
    const a2 = buscar('A', 2);
    const a3 = buscar('A', 3);

    expect(a1?.classList.contains('assento--selecionado')).toBe(true);
    expect(a2?.classList.contains('assento--duplo')).toBe(true);
    expect(a3?.classList.contains('assento--cadeirante')).toBe(true);
    expect(a2?.querySelector('.assento-almofada')?.getAttribute('width')).toBe('14');
    expect(a2?.querySelector('.assento-almofada')?.getAttribute('height')).toBe('35');
    expect(a3?.querySelector('.assento-icone')).toBeTruthy();
    expect(a3?.querySelector('.assento-numero')).toBeNull();
  });

  it('emite seatContextMenu apenas quando permitirMenuContexto está ativo', async () => {
    await setup();
    const emit = vi.fn();
    component.seatContextMenu.subscribe(emit);
    const grupo = buscar('A', 1);

    grupo?.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: 120,
        clientY: 240,
      }),
    );
    expect(emit).not.toHaveBeenCalled();

    fixture.componentRef.setInput('permitirMenuContexto', true);
    fixture.detectChanges();

    const evento = new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: 120,
      clientY: 240,
    });
    grupo?.dispatchEvent(evento);

    expect(evento.defaultPrevented).toBe(true);
    expect(emit).toHaveBeenCalledWith({
      assento: assentos[0],
      clientX: 120,
      clientY: 240,
    });
  });
});
