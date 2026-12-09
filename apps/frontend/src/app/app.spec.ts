import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { describe, it, expect, beforeEach } from 'vitest';
import { App } from './app';
import { defaultLanding } from './app.routes';
import { AuthService } from './core/auth/auth.service';

@Component({
  selector: 'test-login-route',
  standalone: true,
  template: '<p>Login stub</p>',
})
class DummyLoginRouteComponent {}

@Component({
  selector: 'test-forgot-route',
  standalone: true,
  template: '<p>Forgot stub</p>',
})
class DummyForgotRouteComponent {}

describe('App', () => {
  const mockAuthService = {
    isAuth: signal(false),
    currentUser: signal(null),
    hasRole: () => false,
    rolesLoaded: signal(false),
    logout: () => {},
  };

  beforeEach(async () => {
    localStorage.clear();
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1280,
    });

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([
          { path: 'login', component: DummyLoginRouteComponent },
          { path: 'forgot-password', component: DummyForgotRouteComponent },
          { path: 'evento-do-dia', component: DummyForgotRouteComponent },
          { path: 'ingressos/emitir', component: DummyForgotRouteComponent },
          { path: 'assentos', component: DummyForgotRouteComponent },
          { path: 'dashboard', component: DummyForgotRouteComponent },
        ]),
        { provide: AuthService, useValue: mockAuthService },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should hide app-header on /login and show it on other guest routes', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/login');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-header')).toBeNull();

    await router.navigateByUrl('/forgot-password');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-header')).toBeTruthy();
  });

  it('should persist desktop sidebarCollapsed state in localStorage', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    expect(app.sidebarCollapsed()).toBe(false);
    app.toggleSidebar();
    expect(app.sidebarCollapsed()).toBe(true);
    expect(localStorage.getItem('ueg_sidebar_collapsed')).toBe('true');

    // Recreating App reads persisted state
    const fixture2 = TestBed.createComponent(App);
    expect(fixture2.componentInstance.sidebarCollapsed()).toBe(true);
  });

  it('should prioritize /evento-do-dia as default landing route when permitted', () => {
    const adminWithEventDay = {
      hasRole: (role: string) =>
        role === 'eventos:ver-ativo' || role === 'users:read',
    } as unknown as AuthService;
    expect(defaultLanding(adminWithEventDay)).toBe('/evento-do-dia');

    const adminWithoutEventDay = {
      hasRole: (role: string) => role === 'users:read',
    } as unknown as AuthService;
    expect(defaultLanding(adminWithoutEventDay)).toBe('/admin');
  });

  it('should automatically collapse sidebar when navigating to another feature', async () => {
    mockAuthService.isAuth.set(true);
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    await router.navigateByUrl('/evento-do-dia');
    fixture.detectChanges();
    expect(app.sidebarCollapsed()).toBe(false);

    await router.navigateByUrl('/ingressos/emitir');
    fixture.detectChanges();
    expect(app.sidebarCollapsed()).toBe(true);
    expect(localStorage.getItem('ueg_sidebar_collapsed')).toBe('true');

    // User can re-expand via toggle, and navigating again collapses automatically
    app.toggleSidebar();
    expect(app.sidebarCollapsed()).toBe(false);

    await router.navigateByUrl('/assentos');
    fixture.detectChanges();
    expect(app.sidebarCollapsed()).toBe(true);

    mockAuthService.isAuth.set(false);
  });

  it('should render /dashboard inside the unified ui-shell with header and sidebar', async () => {
    mockAuthService.isAuth.set(true);
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);

    await router.navigateByUrl('/dashboard');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ui-shell')).toBeTruthy();
    expect(host.querySelector('app-header')).toBeTruthy();
    expect(host.querySelector('app-sidebar')).toBeTruthy();
    expect(host.querySelector('app-dashboard-rail')).toBeNull();

    mockAuthService.isAuth.set(false);
  });
});
