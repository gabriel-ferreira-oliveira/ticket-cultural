import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import type { AssentoMapaView } from './assento-mapa.component';
import { MapaSelecaoAssentosComponent } from './mapa-selecao-assentos.component';

function assento(
  id: string,
  fila: string,
  numero: number,
  situacao: AssentoMapaView['situacao'] = 'DISPONIVEL',
): AssentoMapaView {
  return {
    assentoId: id,
    situacao,
    bloqueioId: null,
    layout: {
      fila,
      numero,
      tipo: 'SIMPLES',
      preferencial: false,
      setor: 'CENTRAL',
      x: numero * 32,
      y: 100,
      rotacao: 0,
      exibirNoMapa: true,
    },
  };
}

describe('MapaSelecaoAssentosComponent', () => {
  let component: MapaSelecaoAssentosComponent;
  let fixture: ReturnType<typeof TestBed.createComponent<MapaSelecaoAssentosComponent>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MapaSelecaoAssentosComponent],
    });
    fixture = TestBed.createComponent(MapaSelecaoAssentosComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('assentos', [
      assento('a1', 'A', 1),
      assento('a2', 'A', 2),
      assento('b1', 'B', 1, 'OCUPADO'),
    ]);
  });

  it('seleciona e desseleciona um assento disponível', () => {
    component.aoClicarAssento({
      assento: component.assentos()[0],
      shift: false,
    });
    expect(component.selecionados()).toEqual(new Set(['a1']));

    component.aoClicarAssento({
      assento: component.assentos()[0],
      shift: false,
    });
    expect(component.selecionados().size).toBe(0);
  });

  it('substitui a seleção quando o limite está cheio', () => {
    const limite = vi.fn();
    const fixture = TestBed.createComponent(MapaSelecaoAssentosComponent);
    fixture.componentRef.setInput('assentos', component.assentos());
    fixture.componentRef.setInput('limiteSelecao', 1);
    const limitado = fixture.componentInstance;
    limitado.limiteAtingido.subscribe(limite);

    limitado.aoClicarAssento({ assento: limitado.assentos()[0], shift: false });
    limitado.aoClicarAssento({ assento: limitado.assentos()[1], shift: false });

    expect(limitado.selecionados()).toEqual(new Set(['a2']));
    expect(limite).not.toHaveBeenCalled();
  });

  it('emite limiteAtingido ao tentar selecionar a fileira acima do limite', () => {
    const limite = vi.fn();
    const fixture = TestBed.createComponent(MapaSelecaoAssentosComponent);
    fixture.componentRef.setInput('assentos', component.assentos());
    fixture.componentRef.setInput('limiteSelecao', 1);
    const limitado = fixture.componentInstance;
    limitado.limiteAtingido.subscribe(limite);

    limitado.aoSelecionarFileira('A');

    expect(limitado.selecionados().size).toBe(0);
    expect(limite).toHaveBeenCalledTimes(1);
  });

  it('não seleciona quando a seleção está desabilitada', () => {
    const fixture = TestBed.createComponent(MapaSelecaoAssentosComponent);
    fixture.componentRef.setInput('assentos', component.assentos());
    fixture.componentRef.setInput('permitirSelecao', false);
    const somenteLeitura = fixture.componentInstance;

    somenteLeitura.aoClicarAssento({
      assento: somenteLeitura.assentos()[0],
      shift: false,
    });

    expect(somenteLeitura.selecionados().size).toBe(0);
  });

  it('emite assentoAcao para assento indisponível', () => {
    const acao = vi.fn();
    component.assentoAcao.subscribe(acao);

    component.aoClicarAssento({
      assento: component.assentos()[2],
      shift: false,
    });

    expect(acao).toHaveBeenCalledWith(
      expect.objectContaining({ assento: component.assentos()[2] }),
    );
  });

  it('seleciona a fileira e responde ao atalho R', () => {
    component.aoSelecionarFileira('A');
    expect(component.selecionados()).toEqual(new Set(['a1', 'a2']));

    const preventDefault = vi.fn();
    component.onAtalhoRotacao({
      key: 'r',
      preventDefault,
      target: document.body,
    } as unknown as KeyboardEvent);

    expect(component.rotacao()).toBe(90);
    expect(preventDefault).toHaveBeenCalled();
  });

  it('substitui o assento mais antigo (FIFO) ao ultrapassar limiteSelecao', () => {
    const lista = [
      assento('a1', 'A', 1),
      assento('a2', 'A', 2),
      assento('a3', 'A', 3),
    ];
    fixture.componentRef.setInput('assentos', lista);
    fixture.componentRef.setInput('limiteSelecao', 2);
    fixture.detectChanges();

    component.aoClicarAssento({ assento: lista[0], shift: false });
    component.aoClicarAssento({ assento: lista[1], shift: false });
    expect(component.selecionados()).toEqual(new Set(['a1', 'a2']));

    component.aoClicarAssento({ assento: lista[2], shift: false });
    expect(component.selecionados()).toEqual(new Set(['a2', 'a3']));
  });
});
