import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { map } from 'rxjs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BadgeComponent } from '../../shared/components/ui/badge.component';
import {
  type CardMenuItem,
  UiCardMenuComponent,
} from '../../shared/components/ui/card-menu/ui-card-menu.component';
import { MensagemErroComponent } from '../../shared/components/ui/mensagem-erro.component';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import type { UnsavedChangesAware } from '../../shared/components/ui/dialog/unsaved-changes';
import { focusFirstInvalidControl } from '../../shared/utils/form-focus.util';
import {
  cpfValido,
  telefoneValido,
  cepValido,
  textoObrigatorio,
} from './usuario-form.validators';
import { AuthService } from '../../core/auth/auth.service';
import { CepApiService } from '../../core/cep/cep-api.service';
import { senhasIguaisValidator } from '../../core/validators/senha.validator';
import {
  UsuariosApiService,
  USUARIOS_POR_PAGINA,
  type UsuarioResumo,
  type DadosUsuario,
  type PerfilUsuario,
} from './usuarios-api.service';
import {
  ResetPasswordDialogComponent,
  type ResetPasswordDialogData,
  type ResetPasswordDialogResult,
} from './reset-password-dialog.component';

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MensagemErroComponent,
    RouterLink,
    BadgeComponent,
    UiCardMenuComponent,
  ],
  templateUrl: './users-list.component.html',
  styleUrl: './users-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersListComponent implements OnInit, UnsavedChangesAware {
  private readonly api = inject(UsuariosApiService);
  private readonly cepApi = inject(CepApiService);
  private consultaCep = 0;
  private temporizadorCep: ReturnType<typeof setTimeout> | null = null;
  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(UiDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private temporizadorMensagem: ReturnType<typeof setTimeout> | null = null;
  readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly router = inject(Router, { optional: true });
  readonly usuarios = signal<UsuarioResumo[]>([]);
  readonly carregando = signal(false);
  readonly erro = signal('');
  readonly mensagem = signal('');
  readonly versaoMensagem = signal(0);
  readonly duracaoMensagemMs = 3000;
  readonly pagina = signal(1);
  readonly total = signal(0);
  readonly itensPorPagina = signal(USUARIOS_POR_PAGINA);
  readonly mostrarInativos = signal(false);
  readonly editando = signal<number | null>(null);
  readonly formularioAberto = signal(false);
  readonly mostrarSenha = signal(false);
  readonly mostrarConfirmarSenha = signal(false);
  readonly busca = this.fb.nonNullable.control('');
  private perfilAnterior: PerfilUsuario | null = null;
  private dadosOriginais: DadosUsuario | null = null;
  readonly form = this.fb.nonNullable.group({
    nomeCompleto: ['', [Validators.required, textoObrigatorio, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    cpf: ['', [Validators.required, cpfValido]],
    dataNascimento: ['', [Validators.required, (c: AbstractControl) => {
      const valor = String(c.value ?? '');
      if (!valor) return null;
      const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor);
      if (!partes) return { dataInvalida: true };
      const iso = `${partes[3]}-${partes[2]}-${partes[1]}`;
      const data = new Date(`${iso}T00:00:00`);
      if (Number.isNaN(data.getTime()) || data.getFullYear() !== Number(partes[3]) || data.getMonth() + 1 !== Number(partes[2]) || data.getDate() !== Number(partes[1])) return { dataInvalida: true };
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      return data < hoje ? null : { dataInvalida: true };
    }]],
    telefone: ['', [Validators.required, telefoneValido]],
    cep: ['', [Validators.required, cepValido]],
    endereco: ['', [Validators.required, textoObrigatorio, Validators.maxLength(160)]],
    bairro: ['', [Validators.required, textoObrigatorio, Validators.maxLength(100)]],
    perfil: [null as PerfilUsuario | null, Validators.required],
    senha: [''],
    confirmarSenha: [''],
  }, { validators: senhasIguaisValidator('senha', 'confirmarSenha') });
  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.temporizadorMensagem !== null) clearTimeout(this.temporizadorMensagem);
      if (this.temporizadorCep !== null) clearTimeout(this.temporizadorCep);
    });
  }
  ngOnInit(): void {
    if (this.route?.snapshot.data['perfilProprio']) {
      const id = Number(this.auth.currentUser()?.id);
      this.editar({ id, nomeCompleto: '', email: '', telefone: '', perfil: 1, ativo: true });
    } else {
      this.carregar();
    }
  }
  carregar(): void {
    this.carregando.set(true);
    this.erro.set('');
    this.api
      .listar(
        this.pagina(),
        this.busca.value.trim(),
        !this.mostrarInativos(),
        this.itensPorPagina(),
      )
      .subscribe({
        next: (res) => {
          this.usuarios.set(res.dados);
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
    this.pagina.set(1);
    this.carregar();
  }
  alternarInativos(): void {
    this.mostrarInativos.update((v) => !v);
    this.pesquisar();
  }

  selecionarInativos(mostrar: boolean): void {
    if (this.mostrarInativos() === mostrar) {
      return;
    }
    this.mostrarInativos.set(mostrar);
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

  podeEditarUsuario(usuario: UsuarioResumo): boolean {
    return (
      usuario.ativo &&
      (this.auth.hasRole('users:create') ||
        usuario.id === Number(this.auth.currentUser()?.id))
    );
  }

  podeAlterarStatus(usuario: UsuarioResumo): boolean {
    return (
      this.auth.hasRole('users:delete') &&
      usuario.id !== Number(this.auth.currentUser()?.id)
    );
  }

  obterMenuUsuario(usuario: UsuarioResumo): CardMenuItem[] {
    const acoes: CardMenuItem[] = [];
    if (this.podeEditarUsuario(usuario)) {
      acoes.push({
        id: 'editar',
        label: 'Editar usuário',
        handler: () => this.editar(usuario),
      });
    }
    if (this.auth.hasRole('users:reset-password') && usuario.ativo) {
      acoes.push({
        id: 'redefinir-senha',
        label: 'Redefinir senha',
        handler: () => this.redefinirSenha(usuario),
      });
    }
    if (this.podeAlterarStatus(usuario)) {
      acoes.push({
        id: 'status',
        label: usuario.ativo ? 'Desativar usuário' : 'Reativar usuário',
        variant: usuario.ativo ? 'destructive' : 'default',
        handler: () => this.confirmarStatus(usuario),
      });
    }
    return acoes;
  }
  mudarPagina(delta: number): void {
    this.pagina.update((p) => p + delta);
    this.carregar();
  }
  alterarLimite(evento: Event): void {
    const valor = Number((evento.target as HTMLSelectElement).value);
    if (![10, 20, 50].includes(valor)) return;
    this.itensPorPagina.set(valor);
    this.pagina.set(1);
    this.carregar();
  }
  novo(): void {
    this.cancelarConsultaCep();
    this.mostrarSenha.set(false);
    this.mostrarConfirmarSenha.set(false);
    this.editando.set(null);
    this.perfilAnterior = null;
    this.dadosOriginais = null;
    this.mensagem.set('');
    this.form.reset({ perfil: null });
    this.form.controls.senha.setValidators([
      Validators.required,
      Validators.minLength(8),
      Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).+$/),
    ]);
    this.form.controls.confirmarSenha.setValidators([Validators.required]);
    this.form.controls.senha.updateValueAndValidity();
    this.form.controls.confirmarSenha.updateValueAndValidity();
    this.formularioAberto.set(true);
    this.erro.set('');
  }
  editar(usuario: UsuarioResumo): void {
    this.cancelarConsultaCep();
    this.erro.set('');
    this.carregando.set(true);
    this.api.buscar(usuario.id).subscribe({
      next: (detalhe) => {
        this.carregando.set(false);
        if (!('dataNascimento' in detalhe)) {
          this.erro.set('Você não tem acesso aos dados completos deste usuário.');
          return;
        }
        this.editando.set(usuario.id);
        this.perfilAnterior = detalhe.perfil;
        this.dadosOriginais = {
          nomeCompleto: detalhe.nomeCompleto,
          email: detalhe.email,
          cpf: detalhe.cpf.replace(/\D/g, ''),
          dataNascimento: detalhe.dataNascimento,
          telefone: detalhe.telefone.replace(/\D/g, ''),
          cep: detalhe.cep.replace(/\D/g, ''),
          endereco: detalhe.endereco,
          bairro: detalhe.bairro,
          perfil: detalhe.perfil,
        };
        this.mensagem.set('');
        this.form.reset({
          ...detalhe,
          dataNascimento: this.dataParaExibicao(detalhe.dataNascimento),
          cpf: this.formatarCpf(detalhe.cpf),
          senha: '',
          confirmarSenha: '',
        });
        this.form.controls.senha.clearValidators();
        this.form.controls.confirmarSenha.clearValidators();
        this.form.controls.senha.updateValueAndValidity();
        this.form.controls.confirmarSenha.updateValueAndValidity();
        this.formularioAberto.set(true);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.exibirErro(e);
      },
    });
  }
  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalidControl(this.elementRef.nativeElement);
      return;
    }
    const {
      senha,
      confirmarSenha: _confirmarSenha,
      ...campos
    } = this.form.getRawValue();
    const dados: DadosUsuario = {
      ...campos,
      dataNascimento: this.dataParaApi(campos.dataNascimento),
      cpf: campos.cpf.replace(/\D/g, ''),
      telefone: campos.telefone.replace(/\D/g, ''),
      cep: campos.cep.replace(/\D/g, ''),
      nomeCompleto: campos.nomeCompleto.trim(),
      email: campos.email.trim().toLowerCase(),
      endereco: campos.endereco.trim(),
      bairro: campos.bairro.trim(),
      perfil: Number(campos.perfil) as PerfilUsuario,
    };
    const id = this.editando();
    if (
      id !== null &&
      this.perfilBloqueado() &&
      this.perfilAnterior !== null &&
      dados.perfil !== this.perfilAnterior
    ) {
      this.form.controls.perfil.setValue(this.perfilAnterior);
      this.mensagem.set('');
      this.dialog
        .confirm({
          title: 'Atenção!',
          message: 'Você não pode alterar o próprio perfil.',
          confirmText: 'Voltar',
          hideCancel: true,
        })
        .subscribe();
      return;
    }
    if (
      id !== null &&
      this.dadosOriginais &&
      Object.keys(this.dadosOriginais).every(
        (chave) =>
          dados[chave as keyof DadosUsuario] === this.dadosOriginais?.[chave as keyof DadosUsuario],
      )
    ) {
      this.dialog
        .confirm({
          title: 'Atenção!',
          message: 'Nenhuma alteração realizada.',
          confirmText: 'Voltar',
          hideCancel: true,
        })
        .subscribe();
      return;
    }
    if (id !== null && !this.auth.hasRole('users:create')) {
      delete (dados as Partial<DadosUsuario>).cpf;
      delete (dados as Partial<DadosUsuario>).perfil;
    }
    if (id !== null && id === Number(this.auth.currentUser()?.id))
      delete (dados as Partial<DadosUsuario>).perfil;
    const rebaixar = id !== null && this.perfilAnterior === 2 && dados.perfil === 1;
    const cadastrarAdmin = id === null && dados.perfil === 2;
    const promover = id !== null && this.perfilAnterior === 1 && dados.perfil === 2;
    if (rebaixar || cadastrarAdmin || promover) {
      this.dialog
        .confirm({
          title: 'Atenção!',
          message: rebaixar
            ? 'Este usuário será rebaixado de Administrador para Funcionário e perderá as permissões de Administrador. Confirma?'
            : 'Este usuário terá acesso de Administrador. Confirma?',
          confirmText: 'Confirmar',
        })
        .subscribe((confirmado) => {
          if (confirmado) this.enviar(id, dados, senha);
        });
      return;
    }
    this.enviar(id, dados, senha);
  }
  perfilBloqueado(): boolean {
    return (
      this.editando() !== null &&
      (!this.auth.hasRole('users:create') ||
        this.editando() === Number(this.auth.currentUser()?.id))
    );
  }
  avisarPerfilProprio(evento: Event): void {
    if (!this.perfilBloqueado()) return;
    if (
      evento instanceof KeyboardEvent &&
      !['Enter', ' ', 'ArrowUp', 'ArrowDown'].includes(evento.key)
    )
      return;
    evento.preventDefault();
    this.mensagem.set('');
    this.dialog
      .confirm({
        title: 'Atenção!',
        message: 'Você não pode alterar o próprio perfil.',
        confirmText: 'Voltar',
        hideCancel: true,
      })
      .subscribe();
  }
  restaurarPerfilProprio(): void {
    if (
      this.perfilBloqueado() &&
      this.perfilAnterior !== null &&
      this.form.controls.perfil.value !== this.perfilAnterior
    ) {
      this.form.controls.perfil.setValue(this.perfilAnterior);
      this.dialog
        .confirm({
          title: 'Atenção!',
          message: 'Você não pode alterar o próprio perfil.',
          confirmText: 'Voltar',
          hideCancel: true,
        })
        .subscribe();
    }
  }
  verificarDuplicidade(campo: 'email' | 'cpf' | 'telefone'): void {
    const controle = this.form.controls[campo];
    if (controle.invalid || !controle.value.trim()) return;
    if (campo === 'cpf' && !this.auth.hasRole('users:create')) return;
    const valor = controle.value;
    this.api.verificarDuplicidade(campo, valor, this.editando()).subscribe({
      next: ({ duplicado }) => {
        if (controle.value !== valor) return;
        if (duplicado) {
          const nome = campo === 'email' ? 'E-mail' : campo === 'cpf' ? 'CPF' : 'Telefone';
          controle.setErrors({ ...controle.errors, serverError: `${nome} já cadastrado.` });
          controle.markAsTouched();
        }
      },
      error: () => {
        /* O servidor também verifica no envio; falhas não são tratadas como disponibilidade. */
      },
    });
  }
  formatarCpf(valor: string): string {
    const digitos = valor.replace(/\D/g, '').slice(0, 11);
    return digitos
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }
  private dataParaExibicao(valor: string): string {
    const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor);
    return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : valor;
  }
  private dataParaApi(valor: string): string {
    const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor);
    return partes ? `${partes[3]}-${partes[2]}-${partes[1]}` : valor;
  }
  aoDigitarData(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const digitos = campo.value.replace(/\D/g, '').slice(0, 8);
    const valor = digitos.replace(/^(\d{2})(\d)/, '$1/$2').replace(/^(\d{2})\/(\d{2})(\d)/, '$1/$2/$3');
    this.form.controls.dataNascimento.setValue(valor);
    campo.value = valor;
  }
  private cancelarConsultaCep(): void {
    this.consultaCep++;
    if (this.temporizadorCep !== null) clearTimeout(this.temporizadorCep);
    this.temporizadorCep = null;
  }
  aoDigitarCep(): void {
    this.cancelarConsultaCep();
    const cep = this.form.controls.cep.value.replace(/\D/g, '');
    if (cep.length !== 8 || this.form.controls.cep.invalid) return;
    const consulta = this.consultaCep;
    const endereco = this.form.controls.endereco.value;
    const bairro = this.form.controls.bairro.value;
    this.temporizadorCep = setTimeout(() => {
      this.cepApi.consultarParaUsuario(cep).subscribe({
        next: (dados) => {
          if (consulta !== this.consultaCep || !this.formularioAberto()) return;
          if (dados.endereco && this.form.controls.endereco.value === endereco) this.form.controls.endereco.setValue(dados.endereco);
          if (dados.bairro && this.form.controls.bairro.value === bairro) this.form.controls.bairro.setValue(dados.bairro);
        },
        error: () => {
          if (consulta !== this.consultaCep || !this.formularioAberto()) return;
          this.erro.set('Não foi possível consultar o CEP. Confira o número ou preencha o endereço manualmente.');
        },
      });
    }, 350);
  }
  aoDigitarCpf(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const inicio = campo.selectionStart ?? campo.value.length;
    const digitosAntes = campo.value.slice(0, inicio).replace(/\D/g, '').length;
    const formatado = this.formatarCpf(campo.value);
    this.form.controls.cpf.setValue(formatado);
    campo.value = formatado;
    let posicao = 0;
    let contagem = 0;
    while (posicao < formatado.length && contagem < digitosAntes) {
      if (/\d/.test(formatado[posicao])) contagem++;
      posicao++;
    }
    campo.setSelectionRange(posicao, posicao);
  }
  private enviar(id: number | null, dados: DadosUsuario, senha: string): void {
    this.carregando.set(true);
    this.erro.set('');
    const pedido =
      id === null ? this.api.criar({ ...dados, senha }) : this.api.atualizar(id, dados);
    pedido.subscribe({
      next: () => {
        this.formularioAberto.set(false);
        this.exibirMensagem('Usuário salvo com sucesso.');
        if (this.route?.snapshot.data['perfilProprio']) void this.router?.navigate(['/users']);
        else this.carregar();
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.exibirErro(e);
      },
    });
  }
  hasUnsavedChanges(): boolean {
    return this.formularioAberto() && this.form.dirty;
  }

  cancelarEdicao(): void {
    if (!this.hasUnsavedChanges()) {
      this.fecharFormulario();
      return;
    }
    this.dialog.confirmDiscardChanges().subscribe((confirmado) => {
      if (confirmado) {
        this.form.markAsPristine();
        this.fecharFormulario();
      }
    });
  }

  private fecharFormulario(): void {
    this.cancelarConsultaCep();
    this.formularioAberto.set(false);
    if (this.route?.snapshot.data['perfilProprio']) void this.router?.navigate(['/users']);
  }
  confirmarStatus(usuario: UsuarioResumo): void {
    this.dialog
      .confirm({
        title: usuario.ativo ? 'Desativar Usuário' : 'Reativar Usuário',
        message: `${usuario.ativo ? 'Deseja desativar' : 'Deseja reativar'} ${usuario.nomeCompleto}?`,
        confirmText: 'Confirmar',
        variant: usuario.ativo ? 'destructive' : 'default',
      })
      .subscribe((confirmado) => {
        if (confirmado) this.alterarStatus(usuario);
      });
  }
  private alterarStatus(usuario: UsuarioResumo): void {
    this.carregando.set(true);
    const pedido = usuario.ativo
      ? this.api.desativar(usuario.id)
      : this.api.ativar(usuario.id).pipe(map(() => undefined));
    pedido.subscribe({
      next: () => {
        this.exibirMensagem(
          `Usuário ${usuario.nomeCompleto} ${usuario.ativo ? 'desativado' : 'ativado'} com sucesso.`,
        );
        this.carregar();
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.exibirErro(e);
      },
    });
  }
  redefinirSenha(usuario: UsuarioResumo): void {
    this.dialog
      .open<ResetPasswordDialogResult | null, ResetPasswordDialogData>(
        ResetPasswordDialogComponent,
        {
          data: { usuario },
          width: '460px',
        },
      )
      .closed.subscribe((resultado) => {
        if (!resultado) return;

        this.api
          .redefinirSenha(
            usuario.id,
            resultado.novaSenha,
            resultado.confirmarNovaSenha,
          )
          .subscribe({
            next: (res) => this.exibirMensagem(res.message),
            error: (e: unknown) => this.exibirErro(e),
          });
      });
  }

  private exibirErro(e: unknown): void {
    const body: unknown = e instanceof HttpErrorResponse ? e.error : null;
    const mensagem =
      typeof body === 'object' && body !== null && 'message' in body ? body.message : null;
    const texto =
      typeof mensagem === 'string'
        ? mensagem
        : 'Não foi possível concluir a operação. Tente novamente.';
    if (this.formularioAberto() && typeof body === 'object' && body !== null) {
      const resposta = body as { error?: unknown; details?: unknown };
      const camposPorCodigo: Record<string, string> = {
        EMAIL_DUPLICADO: 'email',
        CPF_DUPLICADO: 'cpf',
        TELEFONE_DUPLICADO: 'telefone',
        EMAIL_INVALIDO: 'email',
        CPF_INVALIDO: 'cpf',
        TELEFONE_INVALIDO: 'telefone',
        CEP_INVALIDO: 'cep',
        DATA_NASCIMENTO_INVALIDA: 'dataNascimento',
        SENHA_FRACA: 'senha',
      };
      const codigo = typeof resposta.error === 'string' ? resposta.error : '';
      const detalhes: unknown[] = Array.isArray(resposta.details) ? resposta.details : [];
      const campo = camposPorCodigo[codigo];
      if (campo) detalhes.push({ field: campo, message: texto });
      for (const detalhe of detalhes) {
        if (
          typeof detalhe !== 'object' ||
          detalhe === null ||
          !('field' in detalhe) ||
          !('message' in detalhe) ||
          typeof detalhe.field !== 'string' ||
          typeof detalhe.message !== 'string'
        )
          continue;
        const controle = this.form.get(detalhe.field);
        if (!controle) continue;
        controle.setErrors({ ...controle.errors, serverError: detalhe.message });
        controle.markAsTouched();
      }
      if (campo && ['EMAIL_DUPLICADO', 'CPF_DUPLICADO', 'TELEFONE_DUPLICADO'].includes(codigo))
        return;
    }
    this.erro.set(texto);
    this.dialog
      .confirm({ title: 'Atenção!', message: texto, confirmText: 'Voltar', hideCancel: true })
      .subscribe();
  }
  private exibirMensagem(texto: string): void {
    if (this.temporizadorMensagem !== null) clearTimeout(this.temporizadorMensagem);
    this.versaoMensagem.update((versao) => versao + 1);
    this.mensagem.set(texto);
    this.temporizadorMensagem = setTimeout(() => {
      this.mensagem.set('');
      this.temporizadorMensagem = null;
    }, this.duracaoMensagemMs);
  }
}
