import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { UsuariosApiService } from './usuarios-api.service';
import { UsersListComponent } from './users-list.component';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import { CepApiService } from '../../core/cep/cep-api.service';

describe('UsersListComponent', () => {
  const usuario = {
    id: 12,
    nomeCompleto: 'Ana',
    email: 'ana@exemplo.com',
    telefone: '62999991234',
    perfil: 1 as const,
    ativo: true,
    cpf: '52998224725',
    dataNascimento: '1990-01-01',
    cep: '74000000',
    endereco: 'Rua A',
    bairro: 'Centro',
  };
  const api = {
    listar: vi.fn(),
    buscar: vi.fn(),
    criar: vi.fn(),
    atualizar: vi.fn(),
    desativar: vi.fn(),
    ativar: vi.fn(),
    redefinirSenha: vi.fn(),
    verificarDuplicidade: vi.fn(),
  };
  const auth = { hasRole: vi.fn(), currentUser: () => ({ id: 12 }) };
  const dialog = { confirm: vi.fn() };
  const cepApi = { consultarParaUsuario: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    api.listar.mockReturnValue(of({ dados: [usuario], total: 1, pagina: 1, limite: 20 }));
    api.buscar.mockReturnValue(of(usuario));
    api.atualizar.mockReturnValue(of(usuario));
    api.verificarDuplicidade.mockReturnValue(of({ duplicado: true }));
    dialog.confirm.mockReturnValue(of(true));
    cepApi.consultarParaUsuario.mockReturnValue(of({ endereco: 'Rua B', bairro: 'Centro' }));
    auth.hasRole.mockReturnValue(false);
    await TestBed.configureTestingModule({
      imports: [UsersListComponent],
      providers: [
        { provide: UsuariosApiService, useValue: api },
        { provide: AuthService, useValue: auth },
        { provide: UiDialogService, useValue: dialog },
        { provide: CepApiService, useValue: cepApi },
      ],
    }).compileComponents();
  });

  it('carrega a lista com os parâmetros da API numérica', () => {
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    expect(api.listar).toHaveBeenCalledWith(1, '', true, 10);
    expect(fixture.componentInstance.usuarios()[0].id).toBe(12);
  });

  it('funcionário edita a própria conta sem enviar CPF ou perfil', () => {
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    componente.editar(usuario);
    componente.form.controls.nomeCompleto.setValue('Ana Silva');
    componente.salvar();
    expect(api.atualizar).toHaveBeenCalledWith(
      12,
      expect.not.objectContaining({ cpf: expect.anything(), perfil: expect.anything() }),
    );
    const dados = api.atualizar.mock.calls[0][1];
    expect(dados).not.toHaveProperty('cpf');
    expect(dados).not.toHaveProperty('perfil');
  });

  it('dispara a busca ao enviar o formulário de pesquisa', () => {
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    fixture.componentInstance.busca.setValue('529.982.247-25');
    const form = fixture.nativeElement.querySelector('form.busca') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(api.listar).toHaveBeenLastCalledWith(1, '529.982.247-25', true, 10);
  });

  it('formata o CPF no formulário e ao digitar', () => {
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    componente.editar(usuario);
    expect(componente.form.controls.cpf.value).toBe('529.982.247-25');
    expect(componente.formatarCpf('52998224725')).toBe('529.982.247-25');
    expect(componente.formatarCpf('529982')).toBe('529.982');
  });

  it('exibe data brasileira e envia data no formato da API', () => {
    auth.hasRole.mockReturnValue(true);
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    fixture.componentInstance.editar({ ...usuario, id: 13 });
    expect(fixture.componentInstance.form.controls.dataNascimento.value).toBe('01/01/1990');
    fixture.componentInstance.form.controls.nomeCompleto.setValue('Ana Silva');
    fixture.componentInstance.salvar();
    expect(api.atualizar.mock.calls[0][1].dataNascimento).toBe('1990-01-01');
  });

  it('consulta o CEP digitado e preenche endereço e bairro', () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(UsersListComponent);
      fixture.detectChanges();
      const componente = fixture.componentInstance;
      componente.novo();
      componente.form.controls.cep.setValue('01001000');
      componente.aoDigitarCep();
      vi.advanceTimersByTime(350);
      expect(cepApi.consultarParaUsuario).toHaveBeenCalledWith('01001000');
      expect(componente.form.controls.endereco.value).toBe('Rua B');
      expect(componente.form.controls.bairro.value).toBe('Centro');
    } finally {
      vi.useRealTimers();
    }
  });

  it('envia somente os dígitos do CPF ao editar', () => {
    auth.hasRole.mockReturnValue(true);
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    fixture.componentInstance.editar({ ...usuario, id: 13 });
    fixture.componentInstance.form.controls.nomeCompleto.setValue('Ana Silva');
    fixture.componentInstance.salvar();
    expect(api.atualizar.mock.calls[0][1].cpf).toBe('52998224725');
  });

  it('mostra mensagens individuais ao enviar o cadastro vazio', () => {
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    fixture.componentInstance.novo();
    fixture.detectChanges();
    const form = fixture.nativeElement.querySelector('form[novalidate]') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    const conteudo = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(conteudo).toContain('Nome é obrigatório');
    expect(conteudo).toContain('CPF é obrigatório');
    expect(conteudo).toContain('Senha é obrigatório');
    expect(api.criar).not.toHaveBeenCalled();
  });

  it('avisa quando não houve alteração sem salvar', () => {
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    fixture.componentInstance.editar(usuario);
    fixture.componentInstance.salvar();
    expect(dialog.confirm).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Nenhuma alteração realizada.' }),
    );
    expect(api.atualizar).not.toHaveBeenCalled();
  });

  it('solicita confirmação antes de promover um funcionário', () => {
    auth.hasRole.mockReturnValue(true);
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    fixture.componentInstance.editar({ ...usuario, id: 13 });
    fixture.componentInstance.form.controls.perfil.setValue(2);
    fixture.componentInstance.salvar();
    expect(dialog.confirm).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('Administrador') }),
    );
    expect(api.atualizar).toHaveBeenCalled();
  });

  it('ao mudar a quantidade por página, retorna à primeira página e atualiza a consulta', () => {
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    componente.pagina.set(2);
    const select = document.createElement('select');
    const option = document.createElement('option');
    option.value = '20';
    select.appendChild(option);
    select.value = '20';
    componente.alterarLimite({ target: select } as unknown as Event);
    expect(componente.pagina()).toBe(1);
    expect(api.listar).toHaveBeenLastCalledWith(1, '', true, 20);
  });

  it('avisa que o administrador será rebaixado para funcionário', () => {
    auth.hasRole.mockReturnValue(true);
    api.buscar.mockReturnValue(of({ ...usuario, id: 13, perfil: 2 }));
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    fixture.componentInstance.editar({ ...usuario, id: 13, perfil: 2 });
    fixture.componentInstance.form.controls.perfil.setValue(1);
    fixture.componentInstance.salvar();
    expect(dialog.confirm).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('rebaixado de Administrador para Funcionário'),
      }),
    );
  });

  it('informa nome e ação ao desativar um usuário', () => {
    api.desativar.mockReturnValue(of(undefined));
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    fixture.componentInstance.confirmarStatus(usuario);
    expect(fixture.componentInstance.mensagem()).toBe('Usuário Ana desativado com sucesso.');
  });

  it('remove o aviso de sucesso após três segundos e reinicia o prazo ao exibir outro', () => {
    vi.useFakeTimers();
    try {
      api.desativar.mockReturnValue(of(undefined));
      api.ativar.mockReturnValue(of(usuario));
      const fixture = TestBed.createComponent(UsersListComponent);
      fixture.detectChanges();
      const componente = fixture.componentInstance;
      componente.confirmarStatus(usuario);
      fixture.detectChanges();
      const primeiraBarra = fixture.nativeElement.querySelector('.aviso-progresso-barra');
      expect(primeiraBarra).toBeTruthy();
      vi.advanceTimersByTime(2000);
      componente.confirmarStatus({ ...usuario, ativo: false });
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.aviso-progresso-barra')).not.toBe(primeiraBarra);
      vi.advanceTimersByTime(1000);
      expect(componente.mensagem()).toBe('Usuário Ana ativado com sucesso.');
      vi.advanceTimersByTime(2000);
      expect(componente.mensagem()).toBe('');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.aviso-progresso-barra')).toBeNull();
      fixture.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('mostra erro de e-mail duplicado no campo', () => {
    auth.hasRole.mockReturnValue(true);
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    fixture.componentInstance.novo();
    fixture.detectChanges();
    fixture.componentInstance.form.controls.email.setValue('ana@demo.local');
    fixture.componentInstance.verificarDuplicidade('email');
    fixture.detectChanges();
    expect(fixture.componentInstance.form.controls.email.getError('serverError')).toContain(
      'já cadastrado',
    );
  });

  it('impede a alteração do próprio perfil sem exibir sucesso', () => {
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    fixture.componentInstance.editar(usuario);
    fixture.componentInstance.form.controls.perfil.setValue(2);
    fixture.componentInstance.salvar();
    expect(dialog.confirm).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Você não pode alterar o próprio perfil.' }),
    );
    expect(api.atualizar).not.toHaveBeenCalled();
    expect(fixture.componentInstance.mensagem()).toBe('');
  });

  it('renderiza usuários em cards de perfil com filtros ativos/inativos', () => {
    auth.hasRole.mockReturnValue(true);
    const fixture = TestBed.createComponent(UsersListComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    const card = host.querySelector('[data-testid="user-card"]');
    expect(card).not.toBeNull();
    expect(card?.textContent).toContain('Ana');
    expect(card?.textContent).toContain('ana@exemplo.com');

    const inativosBtn = host.querySelector(
      '[data-testid="users-filter-inativos"]',
    ) as HTMLButtonElement;
    inativosBtn.click();
    fixture.detectChanges();

    expect(api.listar).toHaveBeenLastCalledWith(1, '', false, 10);
  });
});
