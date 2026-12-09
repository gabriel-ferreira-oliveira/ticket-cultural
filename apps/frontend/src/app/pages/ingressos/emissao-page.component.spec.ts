import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import type {
  AssentoDto,
  EventoResumoDto,
  EspectadorResumoDto,
  IngressoDto,
  LayoutAssentoDto,
  MapaDoEventoDto,
} from '@repo/utils';
import { ToastService } from '../../shared/components/ui/toast.service';
import { CepApiService } from '../../core/cep/cep-api.service';
import { AssentosService } from '../assentos/assentos.service';
import { DestaqueTvService } from './destaque-tv.service';
import { EmissaoPageComponent } from './emissao-page.component';
import { EspectadoresIngressoService } from './espectadores-ingresso.service';
import { EventosDisponiveisService } from './eventos-disponiveis.service';
import { IngressosService } from './ingressos.service';

const EVENTO_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';

const evento: EventoResumoDto = {
  id: EVENTO_ID,
  titulo: 'Concerto de Inverno',
  inicio: '2026-12-08T20:00:00.000Z',
  fim: '2026-12-08T22:00:00.000Z',
  antecedenciaEmissaoHoras: 24,
  toleranciaEmissaoMinutos: 15,
  status: 'NAO_INICIADO',
  janelaEmissaoAberta: true,
};

const espectador: EspectadorResumoDto = {
  id: 1,
  nome: 'Maria Souza',
  cpf: '52998224725',
  dataNascimento: '1990-05-10T00:00:00.000Z',
  ativo: true,
  necessidade: null,
  dependentes: [
    {
      id: 1,
      nome: 'João Souza',
      dataNascimento: '2015-03-12T00:00:00.000Z',
      grauParentesco: 'Filho',
      necessidade: null,
    },
  ],
};

const layout: LayoutAssentoDto[] = [1, 2, 3, 4].map((numero) => ({
  fila: 'A',
  numero,
  tipo: 'SIMPLES',
  preferencial: false,
  setor: 'ESQUERDO',
  x: 70 + numero * 32,
  y: 150,
  rotacao: 0,
  exibirNoMapa: true,
}));

const assentos: AssentoDto[] = [1, 2, 3, 4].map((numero) => ({
  id: `assento-a${numero}`,
  fila: 'A',
  numero,
  identificacao: `A${numero}`,
  tipo: 'SIMPLES',
  preferencial: false,
  version: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ultimoUsuarioId: null,
}));

const mapa: MapaDoEventoDto = {
  eventoId: EVENTO_ID,
  assentos: assentos.map((assento) => ({
    assentoId: assento.id,
    fila: assento.fila,
    numero: assento.numero,
    identificacao: assento.identificacao,
    tipo: assento.tipo,
    preferencial: assento.preferencial,
    situacao: 'DISPONIVEL',
    bloqueioId: null,
  })),
};

const ingresso: IngressoDto = {
  id: '1',
  eventoId: EVENTO_ID,
  eventoTitulo: evento.titulo,
  eventoInicio: evento.inicio,
  eventoFim: evento.fim,
  espectadorId: 1,
  titularNome: espectador.nome,
  titularCpf: espectador.cpf,
  titularCpfMascarado: '********725',
  numero: '2026-000001',
  status: 'VALIDO',
  emitidoEm: '2026-12-08T18:00:00.000Z',
  canceladoEm: null,
  motivoCancelamento: null,
  viasImpressas: 1,
  ingressoOrigemId: null,
  assentos: [],
  dependentes: [],
  assentosIdentificacao: ['A1', 'A2'],
  dependentesNomes: ['João Souza'],
  version: 1,
  createdAt: '2026-12-08T18:00:00.000Z',
  updatedAt: '2026-12-08T18:00:00.000Z',
};

interface Mocks {
  eventos: { listar: ReturnType<typeof vi.fn> };
  espectadores: {
    buscar: ReturnType<typeof vi.fn>;
    buscarPorId: ReturnType<typeof vi.fn>;
    criar: ReturnType<typeof vi.fn>;
    adicionarDependente: ReturnType<typeof vi.fn>;
  };
  ingressos: { emitir: ReturnType<typeof vi.fn> };
  cep: { consultar: ReturnType<typeof vi.fn> };
  assentos: {
    consultarLayout: ReturnType<typeof vi.fn>;
    listarTodos: ReturnType<typeof vi.fn>;
    consultarMapa: ReturnType<typeof vi.fn>;
  };
  destaque: {
    atualizar: ReturnType<typeof vi.fn>;
    limpar: ReturnType<typeof vi.fn>;
  };
  router: { navigate: ReturnType<typeof vi.fn> };
  toast: { success: ReturnType<typeof vi.fn> };
}

describe('EmissaoPageComponent', () => {
  let component: EmissaoPageComponent;
  let fixture: ComponentFixture<EmissaoPageComponent>;
  let mocks: Mocks;

  const configurar = async (): Promise<void> => {
    mocks = {
      eventos: {
        listar: vi.fn().mockReturnValue(of([evento])),
      },
      espectadores: {
        buscar: vi.fn().mockReturnValue(of([espectador])),
        buscarPorId: vi.fn().mockReturnValue(of(espectador)),
        criar: vi.fn(),
        adicionarDependente: vi.fn(),
      },
      ingressos: {
        emitir: vi.fn().mockReturnValue(of(ingresso)),
      },
      cep: {
        consultar: vi.fn().mockReturnValue(of({ endereco: 'Rua A', bairro: 'Centro' })),
      },
      assentos: {
        consultarLayout: vi.fn().mockReturnValue(of(layout)),
        listarTodos: vi.fn().mockReturnValue(of(assentos)),
        consultarMapa: vi.fn().mockReturnValue(of(mapa)),
      },
      destaque: {
        atualizar: vi.fn(),
        limpar: vi.fn(),
      },
      router: { navigate: vi.fn().mockResolvedValue(true) },
      toast: { success: vi.fn() },
    };

    await TestBed.configureTestingModule({
      imports: [EmissaoPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: EventosDisponiveisService, useValue: mocks.eventos },
        { provide: EspectadoresIngressoService, useValue: mocks.espectadores },
        { provide: CepApiService, useValue: mocks.cep },
        { provide: IngressosService, useValue: mocks.ingressos },
        { provide: AssentosService, useValue: mocks.assentos },
        { provide: DestaqueTvService, useValue: mocks.destaque },
        { provide: Router, useValue: mocks.router },
        { provide: ToastService, useValue: mocks.toast },
      ],
    }).compileComponents();

    const fixtureLocal = TestBed.createComponent(EmissaoPageComponent);
    fixture = fixtureLocal;
    component = fixtureLocal.componentInstance;
  };

  const aguardar = (): Promise<void> =>
    new Promise((resolve) => setTimeout(resolve, 0));

  beforeEach(async () => {
    await configurar();
  });

  it('carrega eventos e o mapa do evento com janela aberta', async () => {
    fixture.detectChanges();
    await aguardar();

    expect(mocks.eventos.listar).toHaveBeenCalledTimes(1);
    expect(component.evento()?.id).toBe(EVENTO_ID);
    expect(component.assentosView()).toHaveLength(4);
    expect(component.mapa()).toHaveLength(4);
    expect(component.podeConfirmar()).toBe(false);
  });

  it('seleciona o espectador pelo resultado da busca', () => {
    component.onBusca({ target: { value: 'Maria' } } as unknown as Event);
    component.pesquisar();

    expect(mocks.espectadores.buscar).toHaveBeenCalledWith('Maria');
    expect(component.espectador()?.id).toBe(1);
    expect(component.resultados()).toHaveLength(0);
  });

  it('emite o ingresso do titular e dependente e abre o comprovante', async () => {
    component.evento.set(evento);
    component.espectador.set(espectador);
    component.selecionados.set(new Set(['assento-a1', 'assento-a2']));
    component.dependentesSelecionados.set(new Set([1]));
    component.selecaoValida.set(true);

    component.confirmar();

    expect(mocks.ingressos.emitir).toHaveBeenCalledWith({
      eventoId: EVENTO_ID,
      espectadorId: 1,
      assentos: [
        { assentoId: 'assento-a1', dependenteId: null },
        { assentoId: 'assento-a2', dependenteId: 1 },
      ],
    });
    expect(mocks.destaque.limpar).toHaveBeenCalledWith();
    expect(mocks.router.navigate).toHaveBeenCalledWith(
      ['/ingressos', '1', 'comprovante'],
      { queryParams: { imprimir: 1 } },
    );
  });

  it('limpa o titular e os dependentes selecionados', () => {
    component.espectador.set(espectador);
    component.dependentesSelecionados.set(new Set([1]));

    component.limparEspectador();

    expect(component.espectador()).toBeNull();
    expect(component.dependentesSelecionados().size).toBe(0);
  });

  it('consulta o ViaCEP ao digitar 8 dígitos de CEP e preenche endereço e bairro', () => {
    mocks.cep.consultar.mockReturnValue(
      of({ endereco: 'Rua das Flores', bairro: 'Setor Central' }),
    );

    component.onCepInput({ target: { value: '75020-010' } } as unknown as Event);

    expect(component.novoCep()).toBe('75020010');
    expect(mocks.cep.consultar).toHaveBeenCalledWith('75020010');
    expect(component.novoEndereco()).toBe('Rua das Flores');
    expect(component.novoBairro()).toBe('Setor Central');
    expect(component.espConsultandoCep()).toBe(false);
  });

  it('não consulta o CEP quando tem menos de 8 dígitos', () => {
    component.onCepInput({ target: { value: '75020' } } as unknown as Event);

    expect(component.novoCep()).toBe('75020');
    expect(mocks.cep.consultar).not.toHaveBeenCalled();
  });

  it('exige e-mail válido e CEP de 8 dígitos ao cadastrar espectador rápido', () => {
    component.novoNome.set('Carlos Lima');
    component.novoCpf.set('52998224725');
    component.novoNascimento.set('1991-04-15');
    component.novoTelefone.set('62999990000');
    component.novoEmail.set('');
    component.novoCep.set('75020010');
    component.novoEndereco.set('Rua das Flores');
    component.novoBairro.set('Centro');

    component.salvarEspectador();

    expect(mocks.espectadores.criar).not.toHaveBeenCalled();
    expect(component.espErro()).toContain('e-mail válido');

    mocks.espectadores.criar.mockReturnValue(of(espectador));
    component.novoEmail.set('Carlos@Exemplo.com');
    component.salvarEspectador();

    expect(mocks.espectadores.criar).toHaveBeenCalledWith({
      nome: 'Carlos Lima',
      cpf: '52998224725',
      dataNascimento: '1991-04-15',
      telefone: '62999990000',
      email: 'carlos@exemplo.com',
      cep: '75020010',
      endereco: 'Rua das Flores',
      bairro: 'Centro',
      sexo: null,
      necessidade: null,
    });
    expect(component.espectador()?.id).toBe(1);
    expect(component.espFormAberto()).toBe(false);
  });

  it('limpa o destaque da TV ao sair da tela', () => {
    fixture.destroy();

    expect(mocks.destaque.limpar).toHaveBeenCalledTimes(1);
  });
});
