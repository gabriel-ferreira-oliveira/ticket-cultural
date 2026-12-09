import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  WritableSignal,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  NECESSIDADES_OPERACIONAIS,
  mascararCpfUltimos3,
  type AssentoDto,
  type CriarDependenteRapidoDto,
  type CriarEspectadorRapidoDto,
  type EmitirIngressoDto,
  type EspectadorResumoDto,
  type EventoResumoDto,
  type LayoutAssentoDto,
  type MapaAssentoDto,
  type NecessidadeOperacional,
} from '@repo/utils';
import {
  LIMITE_INGRESSOS,
  sugerirGrupo,
  type AssentoSugestao,
} from '../../core/ingressos/sugestao-ingressos';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import { ToastService } from '../../shared/components/ui/toast.service';
import { CepApiService } from '../../core/cep/cep-api.service';
import { AssentosService } from '../assentos/assentos.service';
import type { AssentoMapaView } from '../assentos/assento-mapa.component';
import { MapaSelecaoAssentosComponent } from '../assentos/mapa-selecao-assentos.component';
import { gerarPlanta } from '../assentos/assento-planta.component.geometry';
import { DestaqueTvService } from './destaque-tv.service';
import { EspectadoresIngressoService } from './espectadores-ingresso.service';
import { EventosDisponiveisService } from './eventos-disponiveis.service';
import { IngressosService } from './ingressos.service';

const NECESSIDADE_LABEL: Record<string, string> = {
  CADEIRANTE: 'Cadeirante',
  OBESIDADE: 'Obesidade (assento duplo)',
  FISICA: 'Física (cadeirante ou duplo)',
};

@Component({
  selector: 'app-emissao-page',
  standalone: true,
  imports: [MapaSelecaoAssentosComponent, ButtonComponent, DatePipe],
  templateUrl: './emissao-page.component.html',
  styleUrl: './emissao-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmissaoPageComponent implements OnInit, OnDestroy {
  private readonly eventosService = inject(EventosDisponiveisService);
  private readonly espectadoresService = inject(EspectadoresIngressoService);
  private readonly ingressosService = inject(IngressosService);
  private readonly assentosService = inject(AssentosService);
  private readonly cepService = inject(CepApiService);
  private readonly destaque = inject(DestaqueTvService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly necessidades = NECESSIDADES_OPERACIONAIS.map((value) => ({
    value,
    label: NECESSIDADE_LABEL[value] ?? value,
  }));
  readonly limite = LIMITE_INGRESSOS;
  readonly hoje = new Date().toISOString().slice(0, 10);

  readonly eventos = signal<EventoResumoDto[]>([]);
  readonly evento = signal<EventoResumoDto | null>(null);
  readonly busca = signal('');
  readonly resultados = signal<EspectadorResumoDto[]>([]);
  readonly buscando = signal(false);
  readonly espectador = signal<EspectadorResumoDto | null>(null);
  readonly dependentesSelecionados = signal<ReadonlySet<number>>(new Set());

  readonly layout = signal<LayoutAssentoDto[]>([]);
  readonly catalogo = signal<AssentoDto[]>([]);
  readonly mapa = signal<MapaAssentoDto[] | null>(null);
  readonly carregandoMapa = signal(false);
  readonly selecionados = signal<ReadonlySet<string>>(new Set());
  readonly selecaoValida = signal(true);
  readonly sugestaoMensagem = signal<string | null>(null);
  readonly erro = signal<string | null>(null);
  readonly confirmando = signal(false);

  private sugestaoAplicadaPara: readonly AssentoSugestao[] | null = null;
  private sugestaoAplicadaN = 0;

  readonly espFormAberto = signal(false);
  readonly espErro = signal<string | null>(null);
  readonly espSalvando = signal(false);
  readonly novoNome = signal('');
  readonly novoCpf = signal('');
  readonly novoNascimento = signal('');
  readonly novoTelefone = signal('');
  readonly novoEmail = signal('');
  readonly novoCep = signal('');
  readonly novoEndereco = signal('');
  readonly novoBairro = signal('');
  readonly novoNecessidade = signal<NecessidadeOperacional | ''>('');
  readonly espConsultandoCep = signal(false);
  private consultaCepAtual = 0;

  readonly depFormAberto = signal(false);
  readonly depErro = signal<string | null>(null);
  readonly depSalvando = signal(false);
  readonly depNome = signal('');
  readonly depNascimento = signal('');
  readonly depGrau = signal('');
  readonly depNecessidade = signal<NecessidadeOperacional | ''>('');

  readonly catalogoPorChave = computed(
    () =>
      new Map(
        this.catalogo().map((assento) => [
          `${assento.fila}:${assento.numero}`,
          assento,
        ]),
      ),
  );

  readonly mapaPorChave = computed(
    () =>
      new Map(
        (this.mapa() ?? []).map((assento) => [
          `${assento.fila}:${assento.numero}`,
          assento,
        ]),
      ),
  );

  readonly assentosView = computed<AssentoMapaView[]>(() => {
    const catalogo = this.catalogoPorChave();
    const mapa = this.mapaPorChave();

    return this.layout()
      .filter((assento) => assento.exibirNoMapa)
      .map((assento) => {
        const chave = `${assento.fila}:${assento.numero}`;
        const catalogoItem = catalogo.get(chave);
        const mapaItem = mapa.get(chave);
        return {
          layout: assento,
          assentoId: catalogoItem?.id ?? null,
          situacao: mapaItem?.situacao ?? 'DISPONIVEL',
          bloqueioId: mapaItem?.bloqueioId ?? null,
        };
      });
  });

  readonly assentosSugestao = computed<AssentoSugestao[]>(() =>
    gerarPlanta(this.assentosView())
      .assentos.filter((item) => item.assento.assentoId !== null)
      .map((item) => ({
        id: item.assento.assentoId as string,
        fileira: item.assento.layout.fila,
        numero: item.assento.layout.numero,
        bloco: item.bloco,
        tipo: item.assento.layout.tipo,
        preferencial: item.assento.layout.preferencial,
        situacao: item.assento.situacao,
        y: item.y,
      })),
  );

  readonly n = computed(() => 1 + this.dependentesSelecionados().size);

  readonly dependentesSelecionadosArray = computed(() => {
    const selecionados = this.dependentesSelecionados();
    return (this.espectador()?.dependentes ?? []).filter((dependente) =>
      selecionados.has(dependente.id),
    );
  });

  readonly resumoAssentos = computed(() => {
    const dependentes = this.dependentesSelecionadosArray();
    const porId = new Map(
      this.assentosView()
        .filter((assento) => assento.assentoId !== null)
        .map((assento) => [assento.assentoId as string, assento]),
    );

    return [...this.selecionados()].map((id, indice) => {
      const view = porId.get(id);
      return {
        identificacao: view
          ? `${view.layout.fila}${view.layout.numero}`
          : id,
        nome:
          indice === 0
            ? this.espectador()?.nome ?? 'Titular'
            : dependentes[indice - 1]?.nome ?? 'Dependente',
      };
    });
  });

  readonly podeConfirmar = computed(() => {
    const titular = this.espectador();
    const evento = this.evento();
    return (
      titular !== null &&
      evento !== null &&
      evento.janelaEmissaoAberta === true &&
      this.selecionados().size === this.n() &&
      this.dependentesSelecionados().size === this.n() - 1 &&
      this.selecaoValida() &&
      !this.confirmando()
    );
  });

  constructor() {
    effect(() => {
      const n = this.n();
      const assentos = this.assentosSugestao();
      if (assentos.length === 0) return;
      if (
        this.sugestaoAplicadaPara === assentos &&
        this.sugestaoAplicadaN === n
      ) {
        return;
      }

      this.sugestaoAplicadaPara = assentos;
      this.sugestaoAplicadaN = n;
      this.sugerir(n, assentos);
    });

    effect(() => {
      const evento = this.evento();
      const selecionados = this.selecionados();
      if (!evento) return;
      if (selecionados.size === 0) {
        this.destaque.limpar();
        return;
      }

      const ids = this.assentosView()
        .filter(
          (assento) =>
            assento.assentoId !== null &&
            selecionados.has(assento.assentoId),
        )
        .map((assento) => `${assento.layout.fila}${assento.layout.numero}`);
      if (ids.length > 0) {
        this.destaque.atualizar(evento.id, ids);
      }
    });
  }

  ngOnInit(): void {
    this.eventosService.listar().subscribe({
      next: (eventos) => {
        this.eventos.set(eventos);
        const selecionado =
          eventos.find((evento) => evento.janelaEmissaoAberta) ??
          eventos[0] ??
          null;
        this.evento.set(selecionado);
        if (selecionado) {
          void this.carregarMapa();
        }
      },
      error: (erro: unknown) => this.erro.set(this.mensagemErro(erro)),
    });
  }

  ngOnDestroy(): void {
    this.destaque.limpar();
  }

  selecionarEvento(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    if (this.evento()?.id === id) {
      return;
    }

    const evento = this.eventos().find((item) => item.id === id) ?? null;
    this.evento.set(evento);
    this.selecionados.set(new Set());
    this.selecaoValida.set(true);
    if (evento) {
      void this.carregarMapa();
    }
  }

  private async carregarMapa(): Promise<void> {
    const evento = this.evento();
    if (!evento) return;

    this.carregandoMapa.set(true);
    this.erro.set(null);
    try {
      const [layout, catalogo, mapa] = await Promise.all([
        firstValueFrom(this.assentosService.consultarLayout()),
        firstValueFrom(this.assentosService.listarTodos()),
        firstValueFrom(this.assentosService.consultarMapa(evento.id)),
      ]);
      this.layout.set(layout);
      this.catalogo.set(catalogo);
      this.mapa.set(mapa.assentos);
    } catch (erro) {
      this.erro.set(this.mensagemErro(erro));
    } finally {
      this.carregandoMapa.set(false);
    }
  }

  onBusca(event: Event): void {
    this.busca.set((event.target as HTMLInputElement).value);
  }

  pesquisar(): void {
    const termo = this.busca().trim();
    if (!termo) {
      this.erro.set('Informe o CPF ou o nome do espectador');
      return;
    }

    this.buscando.set(true);
    this.erro.set(null);
    this.espectadoresService.buscar(termo).subscribe({
      next: (resultados) => {
        this.buscando.set(false);
        this.resultados.set(resultados);
        if (resultados.length === 1) {
          this.selecionarEspectador(resultados[0]);
        }
      },
      error: (erro: unknown) => {
        this.buscando.set(false);
        this.erro.set(this.mensagemErro(erro));
      },
    });
  }

  selecionarEspectador(espectador: EspectadorResumoDto): void {
    this.espectador.set(espectador);
    this.dependentesSelecionados.set(new Set());
    this.resultados.set([]);
    this.selecionados.set(new Set());
    this.selecaoValida.set(true);
    this.erro.set(null);
  }

  limparEspectador(): void {
    this.espectador.set(null);
    this.dependentesSelecionados.set(new Set());
    this.resultados.set([]);
    this.selecionados.set(new Set());
    this.selecaoValida.set(true);
    this.erro.set(null);
  }

  toggleDependente(id: number): void {
    const atual = new Set(this.dependentesSelecionados());
    if (atual.has(id)) {
      atual.delete(id);
    } else {
      if (atual.size >= 4) {
        this.erro.set('Cada titular pode ter no máximo 4 dependentes');
        return;
      }
      atual.add(id);
    }

    this.dependentesSelecionados.set(atual);
    this.selecionados.set(new Set());
    this.selecaoValida.set(true);
    this.erro.set(null);
  }

  sugerirNovamente(): void {
    const assentos = this.assentosSugestao();
    if (assentos.length === 0) {
      return;
    }

    this.sugerir(this.n(), assentos);
  }

  onSelecaoChange(selecao: ReadonlySet<string>): void {
    this.selecionados.set(selecao);
    if (selecao.size === 0 || this.n() === 1) {
      this.selecaoValida.set(true);
      this.erro.set(null);
      return;
    }

    this.validarSelecaoManual();
  }

  onLimiteAtingido(): void {
    this.erro.set(
      `A reserva permite no máximo ${this.n()} assento(s). Remova um para trocar.`,
    );
  }

  onAssentoIndisponivel(): void {
    this.erro.set('Este assento não está disponível para seleção.');
  }

  private validarSelecaoManual(): void {
    const n = this.n();
    if (n === 1) {
      this.selecaoValida.set(true);
      this.erro.set(null);
      return;
    }

    const selecionados = this.assentosSugestao().filter((assento) =>
      this.selecionados().has(assento.id),
    );
    if (selecionados.length !== n) {
      this.selecaoValida.set(false);
      this.erro.set(null);
      return;
    }

    const linhas = new Set(
      selecionados.map((assento) => `${assento.fileira}|${assento.bloco}`),
    );
    const simples = selecionados.every(
      (assento) =>
        assento.tipo === 'SIMPLES' &&
        !assento.preferencial &&
        assento.situacao === 'DISPONIVEL',
    );
    const numeros = selecionados
      .map((assento) => assento.numero)
      .sort((a, b) => a - b);
    const consecutivos = numeros.every(
      (numero, indice) =>
        indice === 0 || numero === numeros[indice - 1] + 1,
    );
    const ok = linhas.size === 1 && simples && consecutivos;

    this.selecaoValida.set(ok);
    if (!ok) {
      this.erro.set(
        'Selecione assentos livres, simples, não preferenciais, consecutivos e na mesma fileira/bloco.',
      );
      return;
    }

    this.erro.set(null);
    this.sugestaoMensagem.set(
      `Seleção: fileira ${selecionados[0].fileira}, assentos ${numeros[0]} a ${numeros[numeros.length - 1]}`,
    );
  }

  private sugerir(n: number, assentos: readonly AssentoSugestao[]): void {
    const grupo = sugerirGrupo(assentos, n);
    if (!grupo) {
      if (this.selecionados().size > 0) {
        this.selecionados.set(new Set());
      }
      this.selecaoValida.set(false);
      this.sugestaoMensagem.set(
        `Não há ${n} lugares livres juntos nesta sessão`,
      );
      return;
    }

    const selecao = new Set(grupo.map((assento) => assento.id));
    const atual = this.selecionados();
    const mesmaSelecao =
      atual.size === selecao.size &&
      [...selecao].every((id) => atual.has(id));
    if (!mesmaSelecao) {
      this.selecionados.set(selecao);
    }
    this.selecaoValida.set(true);
    const primeiro = grupo[0];
    const ultimo = grupo[grupo.length - 1];
    this.sugestaoMensagem.set(
      `Sugestão: fileira ${primeiro.fileira}, assentos ${primeiro.numero} a ${ultimo.numero}`,
    );
  }

  abrirEspForm(): void {
    this.espErro.set(null);
    this.espFormAberto.set(true);
  }

  fecharEspForm(): void {
    this.espFormAberto.set(false);
    this.espErro.set(null);
  }

  onInput(event: Event, alvo: WritableSignal<string>): void {
    alvo.set((event.target as HTMLInputElement).value);
  }

  onCepInput(event: Event): void {
    const valor = (event.target as HTMLInputElement).value
      .replace(/\D/g, '')
      .slice(0, 8);
    this.novoCep.set(valor);
    if (valor.length === 8) {
      this.consultarCep();
    }
  }

  consultarCep(): void {
    const cep = this.novoCep().replace(/\D/g, '');
    if (cep.length !== 8) {
      return;
    }

    const consulta = ++this.consultaCepAtual;
    this.espConsultandoCep.set(true);
    this.cepService.consultar(cep).subscribe({
      next: (endereco) => {
        if (consulta !== this.consultaCepAtual) return;
        this.espConsultandoCep.set(false);
        if (endereco.endereco) this.novoEndereco.set(endereco.endereco);
        if (endereco.bairro) this.novoBairro.set(endereco.bairro);
      },
      error: () => {
        if (consulta !== this.consultaCepAtual) return;
        this.espConsultandoCep.set(false);
      },
    });
  }

  onSelectNecessidade(
    event: Event,
    alvo: WritableSignal<NecessidadeOperacional | ''>,
  ): void {
    alvo.set(
      (event.target as HTMLSelectElement).value as
        | NecessidadeOperacional
        | '',
    );
  }

  salvarEspectador(): void {
    const nome = this.novoNome().trim();
    const cpf = this.novoCpf().replace(/\D/g, '');
    const nascimento = this.novoNascimento();
    const telefone = this.novoTelefone().trim();
    const email = this.novoEmail().trim().toLowerCase();
    const cep = this.novoCep().replace(/\D/g, '');
    const endereco = this.novoEndereco().trim();
    const bairro = this.novoBairro().trim();

    if (
      !nome ||
      cpf.length !== 11 ||
      !nascimento ||
      !telefone ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
      cep.length !== 8 ||
      !endereco ||
      !bairro
    ) {
      this.espErro.set(
        'Preencha nome, CPF (11 dígitos), nascimento, telefone, e-mail válido, CEP (8 dígitos), endereço e bairro.',
      );
      return;
    }

    const dto: CriarEspectadorRapidoDto = {
      nome,
      cpf,
      dataNascimento: nascimento,
      telefone,
      email,
      cep,
      endereco,
      bairro,
      sexo: null,
      necessidade: this.novoNecessidade() || null,
    };

    this.espSalvando.set(true);
    this.espErro.set(null);
    this.espectadoresService.criar(dto).subscribe({
      next: (espectador) => {
        this.espSalvando.set(false);
        this.selecionarEspectador(espectador);
        this.espFormAberto.set(false);
        this.toast.success('Espectador cadastrado com sucesso!');
      },
      error: (erro: unknown) => {
        this.espSalvando.set(false);
        this.espErro.set(this.mensagemErro(erro));
      },
    });
  }

  abrirDepForm(): void {
    if (!this.espectador()) return;
    this.depErro.set(null);
    this.depFormAberto.set(true);
  }

  fecharDepForm(): void {
    this.depFormAberto.set(false);
    this.depErro.set(null);
  }

  salvarDependente(): void {
    const titular = this.espectador();
    if (!titular) return;

    const nome = this.depNome().trim();
    const nascimento = this.depNascimento();
    const grau = this.depGrau().trim();
    if (!nome || !nascimento || !grau) {
      this.depErro.set('Preencha nome, data de nascimento e grau de parentesco.');
      return;
    }

    const dto: CriarDependenteRapidoDto = {
      nome,
      dataNascimento: nascimento,
      grauParentesco: grau,
      necessidade: this.depNecessidade() || null,
    };

    this.depSalvando.set(true);
    this.depErro.set(null);
    this.espectadoresService
      .adicionarDependente(titular.id, dto)
      .subscribe({
        next: (dependente) => {
          this.depSalvando.set(false);
          this.espectador.set({
            ...titular,
            dependentes: [...titular.dependentes, dependente],
          });
          const atual = new Set(this.dependentesSelecionados());
          atual.add(dependente.id);
          this.dependentesSelecionados.set(atual);
          this.depFormAberto.set(false);
          this.toast.success('Dependente adicionado!');
        },
        error: (erro: unknown) => {
          this.depSalvando.set(false);
          this.depErro.set(this.mensagemErro(erro));
        },
      });
  }

  confirmar(): void {
    const evento = this.evento();
    const espectador = this.espectador();
    if (!evento || !espectador || !this.podeConfirmar()) {
      return;
    }

    const dependentes = this.dependentesSelecionadosArray();
    const assentoIds = [...this.selecionados()];
    const assentos = assentoIds.map((assentoId, indice) => ({
      assentoId,
      dependenteId:
        indice === 0 ? null : dependentes[indice - 1]?.id ?? null,
    }));
    const dto: EmitirIngressoDto = {
      eventoId: evento.id,
      espectadorId: espectador.id,
      assentos,
    };

    this.confirmando.set(true);
    this.erro.set(null);
    this.ingressosService.emitir(dto).subscribe({
      next: (ingresso) => {
        this.confirmando.set(false);
        this.destaque.limpar();
        this.toast.success('Reserva cadastrada com sucesso!');
        void this.router.navigate(
          ['/ingressos', ingresso.id, 'comprovante'],
          { queryParams: { imprimir: 1 } },
        );
      },
      error: (erro: unknown) => {
        this.confirmando.set(false);
        this.erro.set(this.mensagemErro(erro));
        if (erro instanceof HttpErrorResponse && erro.status === 409) {
          this.selecionados.set(new Set());
          this.selecaoValida.set(false);
          void this.carregarMapa();
        }
      },
    });
  }

  cpfMascarado(cpf: string): string {
    return mascararCpfUltimos3(cpf);
  }

  necessidadeLabel(necessidade: NecessidadeOperacional | null): string {
    return necessidade ? NECESSIDADE_LABEL[necessidade] ?? necessidade : '—';
  }

  private mensagemErro(erro: unknown): string {
    if (erro instanceof HttpErrorResponse) {
      const body = erro.error as { message?: string } | null;
      return body?.message ?? 'Não foi possível concluir a operação';
    }
    if (erro instanceof Error) {
      return erro.message;
    }
    return 'Não foi possível concluir a operação';
  }
}
