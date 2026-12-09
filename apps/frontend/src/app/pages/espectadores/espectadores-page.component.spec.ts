import { TestBed } from '@angular/core/testing';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { CepApiService } from '../../core/cep/cep-api.service';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import { EspectadoresApiService } from './espectadores-api.service';
import { EspectadoresPageComponent } from './espectadores-page.component';

describe('EspectadoresPageComponent', () => {
  const apiMock = {
    listar: vi.fn(),
    buscar: vi.fn(),
    detalhar: vi.fn(),
    criar: vi.fn(),
    atualizar: vi.fn(),
    desabilitar: vi.fn(),
    listarDependentes: vi.fn(),
    criarDependente: vi.fn(),
    atualizarDependente: vi.fn(),
    removerDependente: vi.fn(),
    tiposDeficiencia: vi.fn(),
  };

  const authMock = {
    hasRole: vi.fn().mockReturnValue(false),
  };

  const cepMock = {
    consultar: vi.fn(),
  };

  const dialogMock = {
    confirm: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    authMock.hasRole.mockReturnValue(false);
    apiMock.tiposDeficiencia.mockReturnValue(of([
      { id: 1, descricao: 'Outra' },
      { id: 2, descricao: 'Visual' },
      { id: 3, descricao: 'Física' },
    ]));
    apiMock.criar.mockReturnValue(of({}));
    await TestBed.configureTestingModule({
      imports: [EspectadoresPageComponent],
      providers: [
        { provide: EspectadoresApiService, useValue: apiMock },
        { provide: AuthService, useValue: authMock },
        { provide: CepApiService, useValue: cepMock },
        { provide: UiDialogService, useValue: dialogMock },
      ],
    }).compileComponents();
  });

  it('envia datas do titular e dependente em ISO e coloca Outra no fim', () => {
    const component = TestBed.createComponent(EspectadoresPageComponent).componentInstance;
    component.novo();
    expect(component.tipos().map((tipo) => tipo.descricao)).toEqual(['Visual', 'Física', 'Outra']);
    component.form.patchValue({ nome: 'Ana', cpf: '12345678909', dataNascimento: '12/05/2001', telefone: '6299585563', email: 'ana@example.com', cep: '01001000', endereco: 'Praça da Sé', bairro: 'Sé', possuiDeficiencia: 'sim', tipoDeficienciaId: '2' });
    component.adicionarDependente();
    component.dependentes.at(0).patchValue({ nomeCompleto: 'Paulo', dataNascimento: '04/06/2019', grauParentesco: 'Filho', possuiDeficiencia: 'sim', tipoDeficienciaId: '2' });
    component.salvar();
    expect(apiMock.criar).toHaveBeenCalledWith(expect.objectContaining({
      dataNascimento: '2001-05-12',
      possuiDeficiencia: true,
      tipoDeficienciaId: 2,
      dependentes: [expect.objectContaining({ dataNascimento: '2019-06-04', tipoDeficienciaId: 2 })],
    }));
  });

  it('rejeita data inexistente e marca campos obrigatórios ao salvar', () => {
    const component = TestBed.createComponent(EspectadoresPageComponent).componentInstance;
    component.novo();
    component.form.controls.dataNascimento.setValue('31/02/2001');
    component.salvar();
    expect(component.form.controls.dataNascimento.hasError('dataInvalida')).toBe(true);
    expect(component.form.controls.nome.touched).toBe(true);
    expect(apiMock.criar).not.toHaveBeenCalled();
  });

  it('permite salvar titular e dependente sem informar deficiência', () => {
    const component = TestBed.createComponent(EspectadoresPageComponent).componentInstance;
    component.novo();
    component.form.patchValue({ nome: 'Ana', cpf: '12345678909', dataNascimento: '12/05/2001', telefone: '6299585563', email: 'ana@example.com', cep: '01001000', endereco: 'Praça da Sé', bairro: 'Sé' });
    component.adicionarDependente();
    component.dependentes.at(0).patchValue({ nomeCompleto: 'Paulo', dataNascimento: '04/06/2019', grauParentesco: 'Filho' });
    component.salvar();
    expect(apiMock.criar).toHaveBeenCalledWith(expect.objectContaining({
      possuiDeficiencia: null,
      dependentes: [expect.objectContaining({ possuiDeficiencia: null })],
    }));
  });

  it('envia identificadores numéricos ao atualizar e remover dependente', () => {
    authMock.hasRole.mockReturnValue(true);
    apiMock.listar.mockReturnValue(of({ dados: [], total: 0, pagina: 1, limite: 10 }));
    dialogMock.confirm.mockReturnValue(of(true));
    const dependente = { id: 42, espectadorId: 7, version: 3, nomeCompleto: 'João Silva', dataNascimento: '2016-05-10', grauParentesco: 'Filho', possuiDeficiencia: false, tipoDeficienciaId: null };
    apiMock.detalhar.mockReturnValue(of({ id: 7, email: 'maria@example.com', version: 1, pessoa: { nome: 'Maria', cpf: '52998224725', dataNascimento: '1990-05-10', telefone: '62999990000', cep: '75020010', endereco: 'Rua A', bairro: 'Centro', sexo: null } }));
    apiMock.listarDependentes.mockReturnValue(of([dependente]));
    apiMock.atualizarDependente.mockReturnValue(of({ ...dependente, version: 4 }));
    apiMock.removerDependente.mockReturnValue(of(undefined));
    const fixture = TestBed.createComponent(EspectadoresPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.editar({ id: 7, nome: 'Maria', email: 'maria@example.com', cpf: '52998224725', telefone: '62999990000', dataNascimento: '1990-05-10', version: 1 });
    component.salvarDependente(0);
    expect(apiMock.atualizarDependente).toHaveBeenCalledWith(7, 42, expect.objectContaining({ version: 3 }));
    component.removerDependente(0);
    expect(apiMock.removerDependente).toHaveBeenCalledWith(7, 42, 4);
  });

  it('renderiza espectadores como cards de perfil com mini-cards de dependentes e filtro rápido', () => {
    authMock.hasRole.mockReturnValue(true);
    apiMock.listar.mockReturnValue(
      of({
        dados: [
          {
            id: 1,
            nome: 'Maria Silva',
            email: 'maria@example.com',
            cpf: '***.***.***-42',
            telefone: '(62) 99999-1111',
            dataNascimento: '1988-05-12',
            bairro: 'Setor Bueno',
            version: 1,
            dependentes: [
              {
                id: 101,
                nomeCompleto: 'Lucas Silva',
                grauParentesco: 'Filho',
                dataNascimento: '2016-04-10',
              },
            ],
          },
          {
            id: 2,
            nome: 'Fernanda Costa',
            email: 'fernanda@example.com',
            cpf: '***.***.***-87',
            telefone: '(62) 98888-2222',
            dataNascimento: '1995-08-24',
            bairro: 'Centro',
            version: 1,
            dependentes: [],
          },
        ],
        total: 2,
        pagina: 1,
        limite: 10,
      }),
    );

    const fixture = TestBed.createComponent(EspectadoresPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelectorAll('[data-testid="espectador-card"]').length).toBe(2);
    expect(host.querySelectorAll('[data-testid="dependente-mini-card"]').length).toBe(1);
    expect(host.textContent).toContain('Lucas Silva');

    const filterBtn = host.querySelector(
      '[data-testid="espectadores-filter-dependentes"]',
    ) as HTMLButtonElement;
    filterBtn.click();
    fixture.detectChanges();

    expect(host.querySelectorAll('[data-testid="espectador-card"]').length).toBe(1);
  });
});
