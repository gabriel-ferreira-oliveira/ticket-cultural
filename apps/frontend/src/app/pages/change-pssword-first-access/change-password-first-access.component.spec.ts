import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../shared/components/ui/toast.service';
import { ChangePasswordFirstAccessComponent } from './change-password-first-access.component';

describe('ChangePasswordFirstAccessComponent', () => {
  let component: ChangePasswordFirstAccessComponent;
  let fixture: ComponentFixture<ChangePasswordFirstAccessComponent>;

  const authServiceMock = {
    changePasswordFirstAccess: vi.fn(),
    applyAccessToken: vi.fn(),
    loadRoles: vi.fn(),
    logout: vi.fn(),
  };
  const toastServiceMock = {
    success: vi.fn(),
  };
  const routerMock = {
    navigate: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    authServiceMock.changePasswordFirstAccess.mockReturnValue(
      of({
        message: 'Nova senha cadastrada com sucesso!',
        access_token: 'novo-token',
        exigeAlteracaoSenha: false,
      }),
    );
    authServiceMock.applyAccessToken.mockReturnValue(true);
    authServiceMock.loadRoles.mockReturnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [ChangePasswordFirstAccessComponent],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        { provide: ToastService, useValue: toastServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ChangePasswordFirstAccessComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('requires at least 8 characters and matching confirmation', () => {
    const { novaSenha, confirmarNovaSenha } =
      component.changePasswordForm.controls;

    novaSenha.setValue('curta');
    confirmarNovaSenha.setValue('curta');
    expect(component.changePasswordForm.invalid).toBe(true);

    novaSenha.setValue('SenhaNova@123');
    confirmarNovaSenha.setValue('SenhaNova@124');
    expect(component.changePasswordForm.invalid).toBe(true);

    confirmarNovaSenha.setValue('SenhaNova@123');
    expect(component.changePasswordForm.valid).toBe(true);
  });

  it('submits the new password, updates the session, and navigates home', () => {
    component.changePasswordForm.setValue({
      novaSenha: 'SenhaNova@123',
      confirmarNovaSenha: 'SenhaNova@123',
    });

    component.onChangePassword();

    expect(authServiceMock.changePasswordFirstAccess).toHaveBeenCalledWith(
      'SenhaNova@123',
      'SenhaNova@123',
    );
    expect(authServiceMock.applyAccessToken).toHaveBeenCalledWith('novo-token');
    expect(toastServiceMock.success).toHaveBeenCalledWith(
      'Nova senha cadastrada com sucesso!',
    );
    expect(authServiceMock.loadRoles).toHaveBeenCalled();
    expect(routerMock.navigate).toHaveBeenCalledWith(['/']);
    expect(authServiceMock.logout).not.toHaveBeenCalled();
  });

  it('shows backend errors and allows retrying', () => {
    authServiceMock.changePasswordFirstAccess.mockReturnValue(
      throwError(() => ({ error: { message: 'A troca não está pendente.' } })),
    );
    component.changePasswordForm.setValue({
      novaSenha: 'SenhaNova@123',
      confirmarNovaSenha: 'SenhaNova@123',
    });

    component.onChangePassword();

    expect(component.errorMsg()).toBe('A troca não está pendente.');
    expect(component.isLoading()).toBe(false);
    expect(authServiceMock.logout).not.toHaveBeenCalled();
  });
});
