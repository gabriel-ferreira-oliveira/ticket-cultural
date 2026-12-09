import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { CepApiService } from '../../core/cep/cep-api.service';
import { BadgeComponent } from '../../shared/components/ui/badge.component';
import {
  type CardMenuItem,
  UiCardMenuComponent,
} from '../../shared/components/ui/card-menu/ui-card-menu.component';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import type { UnsavedChangesAware } from '../../shared/components/ui/dialog/unsaved-changes';
import { MensagemErroComponent } from '../../shared/components/ui/mensagem-erro.component';
import { focusFirstInvalidControl } from '../../shared/utils/form-focus.util';
import {
  cepValido,
  cpfValido,
  telefoneValido,
  textoObrigatorio,
} from '../admin/usuario-form.validators';
import {
  Dependente,
  DependenteDados,
  EspectadorDados,
  EspectadorResumo,
  EspectadoresApiService,
  TipoDeficiencia,
} from './espectadores-api.service';

function dataBrasileira(valor: string): Date | null {
  const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor);
  if (!partes) return null;
  const data = new Date(Number(partes[3]), Number(partes[2]) - 1, Number(partes[1]));
  return data.getFullYear() === Number(partes[3]) && data.getMonth() === Number(partes[2]) - 1 && data.getDate() === Number(partes[1]) ? data : null;
}
function dataParaExibicao(valor: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : valor;
}
function dataParaApi(valor: string): string {
  const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor);
  return partes ? `${partes[3]}-${partes[2]}-${partes[1]}` : valor;
}
function nascimentoBrasileiro(controle: AbstractControl): ValidationErrors | null {
  const valor = String(controle.value ?? '');
  if (!valor) return null;
  const data = dataBrasileira(valor);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return data && data < hoje ? null : { dataInvalida: true };
}
function menorDeIdade(controle: AbstractControl): ValidationErrors | null {
  const valor = String(controle.value ?? '');
  if (!valor) return null;
  const data = dataBrasileira(valor);
  if (!data) return { dataInvalida: true };
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  let idade = hoje.getFullYear() - data.getFullYear();
  if (
    hoje.getMonth() < data.getMonth() ||
    (hoje.getMonth() === data.getMonth() && hoje.getDate() < data.getDate())
  )
    idade--;
  return data > hoje || idade >= 18 ? { menorInvalido: true } : null;
}

@Component({
  selector: 'app-espectadores-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MensagemErroComponent,
    BadgeComponent,
    UiCardMenuComponent,
  ],
  templateUrl: './espectadores-page.component.html',
  styleUrls: ['../admin/users-list.component.scss', './espectadores-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EspectadoresPageComponent implements OnInit, UnsavedChangesAware {
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(EspectadoresApiService);
  private readonly cepApi = inject(CepApiService);
  private readonly dialog = inject(UiDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer: ReturnType<typeof setTimeout> | null = null;
  private versaoAtual = 0;
  private cepOriginal = '';
  private pesquisaAtiva = '';
  private sessaoFormulario = 0;
  private consultaCepAtual = 0;
  private cepEmConsulta = '';
  readonly busca = this.fb.nonNullable.control('');
  readonly espectadores = signal<EspectadorResumo[]>([]);
  readonly tipos = signal<TipoDeficiencia[]>([]);
  readonly aberto = signal(false);
  readonly editando = signal<number | null>(null);
  readonly carregando = signal(false);
  readonly erro = signal('');
  readonly mensagem = signal('');
  readonly versaoMensagem = signal(0);
  readonly pagina = signal(1);
  readonly limite = signal(10);
  readonly total = signal(0);
  readonly pesquisou = signal(false);
  readonly consultandoCep = signal(false);
  readonly filtroRapido = signal<'todos' | 'com-dependentes'>('todos');
  readonly exibirMiniCards = signal(true);

  readonly totalComDependentes = computed(
    () =>
      this.espectadores().filter((item) => (item.dependentes?.length ?? 0) > 0)
        .length,
  );

  readonly espectadoresVisiveis = computed(() => {
    const lista = this.espectadores();
    if (this.filtroRapido() === 'com-dependentes') {
      return lista.filter((item) => (item.dependentes?.length ?? 0) > 0);
    }
    return lista;
  });
  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, textoObrigatorio, Validators.maxLength(150)]],
    cpf: ['', [Validators.required, cpfValido]],
    dataNascimento: ['', [Validators.required, nascimentoBrasileiro]],
    telefone: ['', [Validators.required, telefoneValido]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    sexo: [''],
    possuiDeficiencia: [''],
    tipoDeficienciaId: [''],
    cep: ['', [Validators.required, cepValido]],
    endereco: ['', [Validators.required, textoObrigatorio, Validators.maxLength(200)]],
    bairro: ['', [Validators.required, textoObrigatorio, Validators.maxLength(200)]],
    dependentes: this.fb.array<ReturnType<EspectadoresPageComponent['criarGrupoDependente']>>([]),
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.timer !== null) clearTimeout(this.timer);
    });
  }
  get dependentes(): FormArray<ReturnType<EspectadoresPageComponent['criarGrupoDependente']>> {
    return this.form.controls.dependentes;
  }
  get podeDadosSensiveis(): boolean {
    return this.auth.hasRole('global:dados-sensiveis');
  }
  ngOnInit(): void {
    if (this.auth.hasRole('espectadores:listar')) this.carregar();
  }
  private criarGrupoDependente(dep?: Dependente) {
    return this.fb.nonNullable.group({
      id: this.fb.control<number | null>(dep?.id ?? null),
      version: [dep?.version ?? 0],
      nomeCompleto: [
        dep?.nomeCompleto ?? '',
        [Validators.required, textoObrigatorio, Validators.maxLength(150)],
      ],
      dataNascimento: [
        dataParaExibicao(dep?.dataNascimento ?? ''),
        [Validators.required, menorDeIdade],
      ],
      grauParentesco: [
        dep?.grauParentesco ?? '',
        [Validators.required, textoObrigatorio, Validators.maxLength(100)],
      ],
      possuiDeficiencia: [
        dep?.possuiDeficiencia == null ? '' : dep.possuiDeficiencia ? 'sim' : 'nao',
      ],
      tipoDeficienciaId: [dep?.tipoDeficienciaId ? String(dep.tipoDeficienciaId) : ''],
    });
  }
  carregar(): void {
    if (!this.pesquisaAtiva && !this.auth.hasRole('espectadores:listar')) {
      this.espectadores.set([]);
      this.total.set(0);
      return;
    }
    this.carregando.set(true);
    this.erro.set('');
    const req = this.pesquisaAtiva
      ? this.api.buscar(this.pesquisaAtiva, this.pagina(), this.limite())
      : this.api.listar(this.pagina(), this.limite());
    req.subscribe({
      next: (res) => {
        this.espectadores.set(res.dados);
        this.total.set(res.total);
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.exibirErro(e);
      },
    });
  }
  pesquisar(): void {
    this.pesquisaAtiva = this.busca.value.trim();
    this.pesquisou.set(!!this.pesquisaAtiva);
    this.pagina.set(1);
    this.carregar();
  }
  limparBusca(): void {
    this.busca.setValue('');
    this.filtroRapido.set('todos');
    this.pesquisar();
  }

  obterIniciais(nome: string): string {
    const partes = nome.trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) {
      return '?';
    }
    if (partes.length === 1) {
      return partes[0].slice(0, 2).toUpperCase();
    }
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  }

  calcularIdade(dataIso: string): string {
    const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(dataIso);
    if (!partes) {
      return '';
    }
    const nascimento = new Date(
      Number(partes[1]),
      Number(partes[2]) - 1,
      Number(partes[3]),
    );
    const hoje = new Date();
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    if (
      hoje.getMonth() < nascimento.getMonth() ||
      (hoje.getMonth() === nascimento.getMonth() &&
        hoje.getDate() < nascimento.getDate())
    ) {
      idade--;
    }
    if (idade < 1) {
      return 'Menor de 1 ano';
    }
    return idade === 1 ? '1 ano' : `${idade} anos`;
  }

  resumirNomesDependentes(item: EspectadorResumo): string {
    const deps = item.dependentes ?? [];
    if (deps.length === 0) {
      return 'Sem dependentes';
    }
    return deps.map((dep) => dep.nomeCompleto.split(/\s+/)[0]).join(', ');
  }

  obterMenuEspectador(item: EspectadorResumo): CardMenuItem[] {
    const acoes: CardMenuItem[] = [];
    if (this.auth.hasRole('espectadores:editar')) {
      acoes.push({
        id: 'editar',
        label: 'Editar espectador',
        handler: () => this.editar(item),
      });
    }
    if (this.auth.hasRole('espectadores:desabilitar')) {
      acoes.push({
        id: 'desabilitar',
        label: 'Desabilitar cadastro',
        variant: 'destructive',
        handler: () => this.desabilitar(item),
      });
    }
    return acoes;
  }
  mudarPagina(delta: number): void {
    this.pagina.update((p) => p + delta);
    this.carregar();
  }
  alterarLimite(evento: Event): void {
    const n = Number((evento.target as HTMLSelectElement).value);
    if (![10, 20, 50].includes(n)) return;
    this.limite.set(n);
    this.pagina.set(1);
    this.carregar();
  }
  hasUnsavedChanges(): boolean {
    return this.aberto() && this.form.dirty;
  }

  cancelarFormulario(): void {
    if (!this.hasUnsavedChanges()) {
      this.aberto.set(false);
      return;
    }
    this.dialog.confirmDiscardChanges().subscribe((confirmado) => {
      if (confirmado) {
        this.form.markAsPristine();
        this.aberto.set(false);
      }
    });
  }

  novo(): void {
    this.sessaoFormulario++;
    this.consultaCepAtual++;
    this.consultandoCep.set(false);
    this.editando.set(null);
    this.versaoAtual = 0;
    this.cepOriginal = '';
    this.form.reset();
    this.dependentes.clear();
    this.erro.set('');
    this.mensagem.set('');
    this.aberto.set(true);
    this.carregarTipos();
  }
  editar(item: EspectadorResumo): void {
    this.carregando.set(true);
    this.erro.set('');
    forkJoin({
      detalhe: this.api.detalhar(item.id),
      dependentes: this.api.listarDependentes(item.id),
    }).subscribe({
      next: ({ detalhe, dependentes }) => {
        this.sessaoFormulario++;
        this.consultaCepAtual++;
        this.consultandoCep.set(false);
        const p = detalhe.pessoa;
        this.editando.set(item.id);
        this.versaoAtual = detalhe.version;
        this.cepOriginal = p.cep.replace(/\D/g, '');
        this.form.reset({
          nome: p.nome,
          cpf: this.formatarCpf(p.cpf),
          email: detalhe.email,
          dataNascimento: dataParaExibicao(p.dataNascimento),
          telefone: p.telefone,
          cep: p.cep,
          endereco: p.endereco,
          bairro: p.bairro,
          sexo: p.sexo ?? '',
          possuiDeficiencia: detalhe.possuiDeficiencia == null ? '' : detalhe.possuiDeficiencia ? 'sim' : 'nao',
          tipoDeficienciaId: detalhe.idTipoDeficiencia ? String(detalhe.idTipoDeficiencia) : '',
        });
        this.dependentes.clear();
        dependentes.forEach((dep) => this.dependentes.push(this.criarGrupoDependente(dep)));
        this.aberto.set(true);
        this.carregando.set(false);
        this.carregarTipos();
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.exibirErro(e);
      },
    });
  }
  private carregarTipos(): void {
    this.api.tiposDeficiencia().subscribe({
      next: (tipos) => this.tipos.set([...tipos].sort((a, b) =>
        Number(a.descricao.trim().toLocaleLowerCase('pt-BR') === 'outra') -
        Number(b.descricao.trim().toLocaleLowerCase('pt-BR') === 'outra'),
      )),
      error: () => {
        this.tipos.set([]);
        this.erro.set('Não foi possível carregar os tipos de deficiência. Tente novamente.');
      },
    });
  }
  adicionarDependente(): void {
    if (this.dependentes.length < 4) this.dependentes.push(this.criarGrupoDependente());
  }
  private dadosDependente(index: number): DependenteDados {
    const d = this.dependentes.at(index).getRawValue();
    return {
      nomeCompleto: d.nomeCompleto.trim(),
      dataNascimento: dataParaApi(d.dataNascimento),
      grauParentesco: d.grauParentesco.trim(),
      possuiDeficiencia: d.possuiDeficiencia === '' ? null : d.possuiDeficiencia === 'sim',
      ...(d.possuiDeficiencia === 'sim' && d.tipoDeficienciaId
        ? { tipoDeficienciaId: Number(d.tipoDeficienciaId) }
        : {}),
    };
  }
  salvarDependente(index: number): void {
    const titular = this.editando();
    const grupo = this.dependentes.at(index);
    if (!titular) return;
    if (grupo.invalid) {
      grupo.markAllAsTouched();
      focusFirstInvalidControl(this.elementRef.nativeElement);
      return;
    }
    const dados = this.dadosDependente(index);
    const atual = grupo.getRawValue();
    const alteracao: Partial<DependenteDados> & { version: number } = {
      ...dados,
      version: atual.version,
    };
    if (!this.podeDadosSensiveis && atual.id) {
      delete alteracao.possuiDeficiencia;
      delete alteracao.tipoDeficienciaId;
    }
    if (this.podeDadosSensiveis && atual.id && dados.possuiDeficiencia && !dados.tipoDeficienciaId)
      alteracao.tipoDeficienciaId = null;
    this.carregando.set(true);
    const req = atual.id
      ? this.api.atualizarDependente(titular, atual.id, alteracao)
      : this.api.criarDependente(titular, dados);
    req.subscribe({
      next: (salvo) => {
        this.dependentes.setControl(index, this.criarGrupoDependente(salvo));
        this.carregando.set(false);
        this.exibirMensagem('Dependente salvo com sucesso.');
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.exibirErro(e);
      },
    });
  }
  removerDependente(index: number): void {
    const titular = this.editando();
    const dados = this.dependentes.at(index).getRawValue();
    const dependenteId = dados.id;
    if (!titular || dependenteId === null) {
      this.dependentes.removeAt(index);
      return;
    }
    this.dialog
      .confirm({
        title: 'Desabilitar dependente',
        message: `Deseja desabilitar ${dados.nomeCompleto}?`,
        confirmText: 'Desabilitar',
        variant: 'destructive',
      })
      .subscribe((confirmado) => {
        if (!confirmado) return;
        this.carregando.set(true);
        this.api.removerDependente(titular, dependenteId, dados.version).subscribe({
          next: () => {
            this.dependentes.removeAt(index);
            this.carregando.set(false);
            this.exibirMensagem('Dependente desabilitado com sucesso.');
          },
          error: (e: unknown) => {
            this.carregando.set(false);
            this.exibirErro(e);
          },
        });
      });
  }
  consultarCep(): void {
    const c = this.form.controls.cep;
    c.updateValueAndValidity();
    if (c.invalid) return;
    const cep = c.value;
    if (this.cepOriginal === cep.replace(/\D/g, '')) return;
    if (this.consultandoCep() && this.cepEmConsulta === cep) return;
    const endereco = this.form.controls.endereco.value;
    const bairro = this.form.controls.bairro.value;
    const sessao = this.sessaoFormulario;
    const consulta = ++this.consultaCepAtual;
    this.cepEmConsulta = cep;
    this.consultandoCep.set(true);
    this.cepApi.consultar(cep).subscribe({
      next: (dados) => {
        if (consulta !== this.consultaCepAtual || sessao !== this.sessaoFormulario) return;
        this.consultandoCep.set(false);
        if (c.value !== cep || !this.aberto()) return;
        if (dados.endereco && this.form.controls.endereco.value === endereco)
          this.form.controls.endereco.setValue(dados.endereco);
        if (dados.bairro && this.form.controls.bairro.value === bairro)
          this.form.controls.bairro.setValue(dados.bairro);
      },
      error: () => {
        if (consulta !== this.consultaCepAtual || sessao !== this.sessaoFormulario) return;
        this.consultandoCep.set(false);
        if (c.value === cep && this.aberto()) {
          c.setErrors({ ...c.errors, serverError: 'Não foi possível consultar o CEP.' });
          c.markAsTouched();
        }
      },
    });
  }
  salvar(): void {
    const campos = this.form.controls;
    const titularInvalido = [
      campos.nome,
      campos.cpf,
      campos.dataNascimento,
      campos.telefone,
      campos.email,
      campos.cep,
      campos.endereco,
      campos.bairro,
      campos.possuiDeficiencia,
    ].some((campo) => campo.invalid);
    if (titularInvalido || (this.editando() === null && this.dependentes.invalid)) {
      this.form.markAllAsTouched();
      focusFirstInvalidControl(this.elementRef.nativeElement);
      return;
    }
    if (
      this.editando() !== null &&
      this.dependentes.controls.some((dep) => !dep.controls.id.value || dep.dirty)
    ) {
      this.dialog
        .confirm({
          title: 'Atenção!',
          message: 'Salve ou remova as alterações dos dependentes antes de salvar o espectador.',
          confirmText: 'Voltar',
          hideCancel: true,
        })
        .subscribe();
      return;
    }
    const f = this.form.getRawValue();
    const dados: EspectadorDados = {
      nome: f.nome.trim(),
      cpf: f.cpf.replace(/\D/g, ''),
      email: f.email.trim().toLowerCase(),
      dataNascimento: dataParaApi(f.dataNascimento),
      telefone: f.telefone.replace(/[\s()-]/g, ''),
      cep: f.cep.replace('-', ''),
      endereco: f.endereco.trim(),
      bairro: f.bairro.trim(),
      ...(f.sexo.trim() ? { sexo: f.sexo.trim() } : {}),
      ...(this.editando() === null || this.podeDadosSensiveis ? {
        possuiDeficiencia: f.possuiDeficiencia === '' ? null : f.possuiDeficiencia === 'sim',
        tipoDeficienciaId: f.possuiDeficiencia === 'sim' && f.tipoDeficienciaId ? Number(f.tipoDeficienciaId) : null,
      } : {}),
    };
    const id = this.editando();
    if (id === null)
      dados.dependentes = this.dependentes.controls.map((_, i) => this.dadosDependente(i));
    if (id !== null && !this.podeDadosSensiveis) delete (dados as Partial<EspectadorDados>).cpf;
    this.carregando.set(true);
    this.erro.set('');
    const req =
      id === null
        ? this.api.criar(dados)
        : this.api.atualizar(id, { ...dados, version: this.versaoAtual });
    req.subscribe({
      next: () => {
        this.aberto.set(false);
        this.carregando.set(false);
        this.exibirMensagem(
          id === null ? 'Espectador cadastrado com sucesso.' : 'Espectador atualizado com sucesso.',
        );
        this.carregar();
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.exibirErro(e);
      },
    });
  }
  desabilitar(item: EspectadorResumo): void {
    this.dialog
      .confirm({
        title: 'Desabilitar espectador',
        message: `Deseja desabilitar ${item.nome}?`,
        confirmText: 'Desabilitar',
        variant: 'destructive',
      })
      .subscribe((ok) => {
        if (!ok) return;
        this.carregando.set(true);
        this.api.desabilitar(item.id, item.version).subscribe({
          next: () => {
            this.carregando.set(false);
            this.exibirMensagem('Espectador desabilitado com sucesso.');
            this.carregar();
          },
          error: (e: unknown) => {
            this.carregando.set(false);
            this.exibirErro(e);
          },
        });
      });
  }
  formatarCpf(valor: string): string {
    const d = valor.replace(/\D/g, '').slice(0, 11);
    return d
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }
  aoDigitarCpf(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const valor = this.formatarCpf(campo.value);
    this.form.controls.cpf.setValue(valor);
    campo.value = valor;
  }
  aoDigitarData(evento: Event, controle: AbstractControl): void {
    const campo = evento.target as HTMLInputElement;
    const digitos = campo.value.replace(/\D/g, '').slice(0, 8);
    const valor = digitos.replace(/^(\d{2})(\d)/, '$1/$2').replace(/^(\d{2})\/(\d{2})(\d)/, '$1/$2/$3');
    controle.setValue(valor);
    campo.value = valor;
  }
  private exibirErro(erro: unknown): void {
    const body: unknown = erro instanceof HttpErrorResponse ? erro.error : null;
    const res =
      typeof body === 'object' && body !== null
        ? (body as { error?: unknown; message?: unknown; details?: unknown })
        : {};
    const texto =
      typeof res.message === 'string'
        ? res.message
        : 'Não foi possível concluir a operação. Tente novamente.';
    const campo =
      res.error === 'CPF_DUPLICADO' || res.error === 'CPF_INVALIDO'
        ? 'cpf'
        : res.error === 'EMAIL_DUPLICADO' || res.error === 'EMAIL_INVALIDO'
          ? 'email'
          : '';
    if (campo && this.aberto()) {
      const controle = this.form.controls[campo];
      controle.setErrors({ ...controle.errors, serverError: texto });
      controle.markAsTouched();
      return;
    }
    this.erro.set(texto);
    this.dialog
      .confirm({ title: 'Atenção!', message: texto, confirmText: 'Voltar', hideCancel: true })
      .subscribe();
  }
  private exibirMensagem(texto: string): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.versaoMensagem.update((v) => v + 1);
    this.mensagem.set(texto);
    this.timer = setTimeout(() => {
      this.mensagem.set('');
      this.timer = null;
    }, 3000);
  }
}
