import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
    apiMock.listar.mockReturnValue(
      of({ dados: [], total: 0, pagina: 1, limite: 10 }),
    );
    apiMock.tiposDeficiencia.mockReturnValue(of([]));
    dialogMock.confirm.mockReturnValue(of(true));

    await TestBed.configureTestingModule({
      imports: [EspectadoresPageComponent],
      providers: [
        { provide: EspectadoresApiService, useValue: apiMock },
        { provide: AuthService, useValue: authMock },
        { provide: CepApiService, useValue: cepMock },
        { provide: UiDialogService, useValue: dialogMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EspectadoresPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('envia id numérico ao atualizar e remover dependente existente', () => {
    const dependente = {
      id: 42,
      espectadorId: 7,
      version: 3,
      nomeCompleto: 'João Silva',
      dataNascimento: '2016-05-10',
      grauParentesco: 'Filho',
      possuiDeficiencia: false,
      tipoDeficienciaId: null,
    };

    apiMock.detalhar.mockReturnValue(
      of({
        id: 7,
        email: 'maria@exemplo.com',
        version: 1,
        pessoa: {
          nome: 'Maria Silva',
          cpf: '52998224725',
          dataNascimento: '1990-05-10',
          telefone: '62999990000',
          cep: '75020010',
          endereco: 'Rua A',
          bairro: 'Centro',
          sexo: null,
        },
      }),
    );
    apiMock.listarDependentes.mockReturnValue(of([dependente]));
    apiMock.atualizarDependente.mockReturnValue(of({ ...dependente, version: 4 }));
    apiMock.removerDependente.mockReturnValue(of(undefined));

    component.editar({
      id: 7,
      nome: 'Maria Silva',
      email: 'maria@exemplo.com',
      cpf: '52998224725',
      telefone: '62999990000',
      dataNascimento: '1990-05-10',
      version: 1,
    });

    component.salvarDependente(0);
    expect(apiMock.atualizarDependente).toHaveBeenCalledWith(
      7,
      42,
      expect.objectContaining({ version: 3 }),
    );

    component.removerDependente(0);
    expect(apiMock.removerDependente).toHaveBeenCalledWith(7, 42, 4);
  });
});
