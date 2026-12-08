import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { VerifyRecoveryCodeComponent } from './verify-recovery-code.component';

describe('VerifyRecoveryCodeComponent', () => {
  let fixture: ComponentFixture<VerifyRecoveryCodeComponent>;
  let component: VerifyRecoveryCodeComponent;
  let router: Router;

  const authServiceMock = {
    verifyRecoveryCode: vi.fn(),
  };

  beforeEach(async () => {
    history.replaceState({ emailRecuperacao: 'usuario@ueg.br' }, '');
    authServiceMock.verifyRecoveryCode.mockReturnValue(
      of({ valido: true, expiraEm: new Date().toISOString() }),
    );

    await TestBed.configureTestingModule({
      imports: [VerifyRecoveryCodeComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(VerifyRecoveryCodeComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  afterEach(() => {
    history.replaceState({}, '');
    vi.clearAllMocks();
  });

  it('preenche o e-mail recebido por state', () => {
    expect(component.form.controls.email.value).toBe('usuario@ueg.br');
  });

  it('valida o código e segue para a redefinição', () => {
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    component.form.setValue({
      email: 'usuario@ueg.br',
      codigo: '123456',
    });

    component.enviar();

    expect(authServiceMock.verifyRecoveryCode).toHaveBeenCalledWith(
      'usuario@ueg.br',
      '123456',
    );
    expect(navigate).toHaveBeenCalledWith(['/reset-password'], {
      state: {
        emailRecuperacao: 'usuario@ueg.br',
        codigoRecuperacao: '123456',
      },
    });
  });

  it('rejeita código fora do formato de 6 dígitos', () => {
    component.form.setValue({
      email: 'usuario@ueg.br',
      codigo: '123',
    });

    expect(component.form.invalid).toBe(true);
  });
});
