import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { ResetPasswordComponent } from './reset-password.component';

describe('ResetPasswordComponent', () => {
  let fixture: ComponentFixture<ResetPasswordComponent>;
  let component: ResetPasswordComponent;

  const authServiceMock = {
    resetPassword: vi.fn(),
  };

  beforeEach(async () => {
    history.replaceState(
      {
        emailRecuperacao: 'usuario@ueg.br',
        codigoRecuperacao: '123456',
      },
      '',
    );
    authServiceMock.resetPassword.mockReturnValue(
      of({ message: 'Senha redefinida com sucesso.' }),
    );

    await TestBed.configureTestingModule({
      imports: [ResetPasswordComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ResetPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    history.replaceState({}, '');
    vi.clearAllMocks();
  });

  it('exige senha forte e confirmação', () => {
    component.resetForm.setValue({
      newPassword: 'fraca',
      confirmarNovaSenha: 'fraca',
    });
    expect(component.resetForm.invalid).toBe(true);

    component.resetForm.setValue({
      newPassword: 'NovaSenha@123',
      confirmarNovaSenha: 'NovaSenha@124',
    });
    expect(component.resetForm.invalid).toBe(true);

    component.resetForm.setValue({
      newPassword: 'NovaSenha@123',
      confirmarNovaSenha: 'NovaSenha@123',
    });
    expect(component.resetForm.valid).toBe(true);
  });

  it('envia e-mail, código e nova senha ao backend', () => {
    component.resetForm.setValue({
      newPassword: 'NovaSenha@123',
      confirmarNovaSenha: 'NovaSenha@123',
    });

    component.onSubmit();

    expect(authServiceMock.resetPassword).toHaveBeenCalledWith({
      email: 'usuario@ueg.br',
      codigo: '123456',
      novaSenha: 'NovaSenha@123',
      confirmarNovaSenha: 'NovaSenha@123',
    });
    expect(component.successMsg()).toBe('Senha redefinida com sucesso.');
  });

  it('bloqueia o formulário quando o state não traz e-mail e código', async () => {
    history.replaceState({}, '');
    await TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ResetPasswordComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
      ],
    }).compileComponents();
    const semDados = TestBed.createComponent(ResetPasswordComponent);
    semDados.detectChanges();

    expect(semDados.componentInstance.dadosInvalidos()).toBe(true);
  });
});
