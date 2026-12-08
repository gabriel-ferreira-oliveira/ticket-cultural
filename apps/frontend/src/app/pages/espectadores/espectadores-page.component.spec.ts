import { TestBed } from '@angular/core/testing';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { CepApiService } from '../../core/cep/cep-api.service';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import { EspectadoresApiService } from './espectadores-api.service';
import { EspectadoresPageComponent } from './espectadores-page.component';

describe('EspectadoresPageComponent', () => {
  let component: EspectadoresPageComponent;
  let fixture: ComponentFixture<EspectadoresPageComponent>;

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
    hasRole: vi.fn().mockReturnValue(true),
  };

  const cepMock = {
    consultar: vi.fn(),
  };

  const dialogMock = {
    confirm: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    api.tiposDeficiencia.mockReturnValue(of([
      { id: 1, descricao: 'Outra' },
      { id: 2, descricao: 'Visual' },
      { id: 3, descricao: 'Física' },
    ]));
    api.criar.mockReturnValue(of({}));
    await TestBed.configureTestingModule({
      imports: [EspectadoresPageComponent],
      providers: [
        { provide: EspectadoresApiService, useValue: api },
        { provide: AuthService, useValue: { hasRole: () => false } },
        { provide: CepApiService, useValue: {} },
        { provide: UiDialogService, useValue: {} },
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
    expect(api.criar).toHaveBeenCalledWith(expect.objectContaining({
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
    expect(api.criar).not.toHaveBeenCalled();
  });

  it('permite salvar titular e dependente sem informar deficiência', () => {
    const component = TestBed.createComponent(EspectadoresPageComponent).componentInstance;
    component.novo();
    component.form.patchValue({ nome: 'Ana', cpf: '12345678909', dataNascimento: '12/05/2001', telefone: '6299585563', email: 'ana@example.com', cep: '01001000', endereco: 'Praça da Sé', bairro: 'Sé' });
    component.adicionarDependente();
    component.dependentes.at(0).patchValue({ nomeCompleto: 'Paulo', dataNascimento: '04/06/2019', grauParentesco: 'Filho' });
    component.salvar();
    expect(api.criar).toHaveBeenCalledWith(expect.objectContaining({
      possuiDeficiencia: null,
      dependentes: [expect.objectContaining({ possuiDeficiencia: null })],
    }));
  });
});
