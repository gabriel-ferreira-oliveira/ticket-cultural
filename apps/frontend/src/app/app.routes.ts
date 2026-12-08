import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, firstValueFrom, take } from 'rxjs';
import { LoginComponent } from './pages/login/login.component';
import { ForgotPasswordComponent } from './pages/forgot-password/forgot-password.component';
import { VerifyRecoveryCodeComponent } from './pages/verify-recovery-code/verify-recovery-code.component';
import { ResetPasswordComponent } from './pages/reset-password/reset-password.component';
import { ChangePasswordFirstAccessComponent } from './pages/change-pssword-first-access/change-password-first-access.component';
import { AccessDeniedComponent } from './pages/access-denied/access-denied.component';
import { UsersListComponent } from './pages/admin/users-list.component';
import { EspectadoresPageComponent } from './pages/espectadores/espectadores-page.component';
import { PerfisPageComponent } from './pages/perfis/perfis-page.component';
import {
  authGuard,
  firstAccessGuard,
  guestGuard,
  roleGuard,
} from './core/auth/auth.guard';
import { AssentosPageComponent } from './pages/assentos/assentos-page.component';
import { IngressosPageComponent } from './pages/ingressos/ingressos-page.component';
import { EmissaoPageComponent } from './pages/ingressos/emissao-page.component';
import { TrocaAssentoPageComponent } from './pages/ingressos/troca-assento-page.component';
import { ComprovantePageComponent } from './pages/ingressos/comprovante-page.component';
import { TvPageComponent } from './pages/tv/tv-page.component';
import { TvGuicheDemoComponent } from './pages/tv/tv-guiche-demo.component';
import { AuthService } from './core/auth/auth.service';

function defaultLanding(authService: AuthService): string {
  if (authService.hasRole('users:read')) {
    return '/admin';
  }
  if (authService.hasRole('assentos:read')) {
    return '/assentos';
  }
  if (authService.hasRole('ingressos:read')) {
    return '/ingressos';
  }
  if (authService.hasRole('dashboard:read')) {
    return '/dashboard';
  }
  if (authService.hasRole('eventos:ver-ativo')) {
    return '/evento-do-dia';
  }
  if (authService.hasRole('eventos:read')) {
    return '/eventos';
  }
  return '/access-denied';
}

function landingRedirect(): Promise<string> {
  const authService = inject(AuthService);
  if (!authService.isAuth()) {
    return Promise.resolve('/login');
  }
  if (authService.isFirstAccessPending()) {
    return Promise.resolve('/change-password-first-access');
  }
  if (authService.rolesLoaded()) {
    return Promise.resolve(defaultLanding(authService));
  }
  const rolesLoaded$ = toObservable(authService.rolesLoaded).pipe(
    filter((loaded) => loaded),
    take(1),
  );
  return firstValueFrom(rolesLoaded$).then(() =>
    defaultLanding(authService),
  );
}

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  {
    path: 'verify-recovery-code',
    component: VerifyRecoveryCodeComponent,
  },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'access-denied', component: AccessDeniedComponent },
  { path: 'tv', component: TvPageComponent, pathMatch: 'full' },
  {
    path: 'tv/guiche',
    component: TvGuicheDemoComponent,
    canActivate: [authGuard, roleGuard('assentos:read')],
  },
  {
    path: 'perfil',
    component: UsersListComponent,
    canActivate: [authGuard, roleGuard('users:read')],
    data: { perfilProprio: true },
  },
  {
    path: 'admin',
    component: UsersListComponent,
    canActivate: [authGuard, roleGuard('users:read')],
  },
  {
    path: 'users',
    component: UsersListComponent,
    canActivate: [authGuard, roleGuard('users:read')],
  },
  {
    path: 'espectadores',
    component: EspectadoresPageComponent,
    canActivate: [authGuard, roleGuard('espectadores:buscar')],
  },
  {
    path: 'perfis',
    component: PerfisPageComponent,
    canActivate: [authGuard, roleGuard('perfis:read')],
  },
  {
    path: 'assentos',
    component: AssentosPageComponent,
    canActivate: [authGuard, roleGuard('assentos:read')],
  },
  {
    path: 'evento-do-dia',
    loadComponent: () =>
      import('./pages/eventos/evento-ativo-page.component').then(
        (module) => module.EventoAtivoPageComponent,
      ),
    canActivate: [authGuard, roleGuard('eventos:ver-ativo')],
  },
  {
    path: 'eventos',
    loadComponent: () =>
      import('./pages/eventos/eventos-page.component').then(
        (module) => module.EventosPageComponent,
      ),
    canActivate: [authGuard, roleGuard('eventos:read')],
  },
  {
    path: 'ingressos/emitir',
    component: EmissaoPageComponent,
    canActivate: [authGuard, roleGuard('ingressos:emitir')],
  },
  {
    path: 'ingressos/:id/trocar-assento',
    component: TrocaAssentoPageComponent,
    canActivate: [authGuard, roleGuard('ingressos:trocar-assento')],
  },
  {
    path: 'ingressos/:id/comprovante',
    component: ComprovantePageComponent,
    canActivate: [authGuard, roleGuard('ingressos:read')],
  },
  {
    path: 'ingressos',
    component: IngressosPageComponent,
    pathMatch: 'full',
    canActivate: [authGuard, roleGuard('ingressos:read')],
  },
  {
    path: 'dashboard',
    canActivate: [authGuard, roleGuard('dashboard:read')],
    children: [
      {
        path: '',
        loadComponent: () =>
          import(
            './pages/painel-indicadores/pages/overview/dashboard-overview-page.component'
          ).then((module) => module.DashboardOverviewPage),
      },
      {
        path: 'eventos/:eventId',
        loadComponent: () =>
          import(
            './pages/painel-indicadores/pages/event-detail/dashboard-event-detail-page.component'
          ).then((module) => module.DashboardEventDetailPage),
      },
      {
        path: 'filtros',
        loadComponent: () =>
          import(
            './pages/painel-indicadores/pages/filters/dashboard-filters-page.component'
          ).then((module) => module.DashboardFiltersPage),
      },
      {
        path: 'relatorio',
        loadComponent: () =>
          import(
            './pages/painel-indicadores/pages/report/dashboard-report-page.component'
          ).then((module) => module.DashboardReportPage),
      },
    ],
  },
  {
    path: 'change-password-first-access',
    component: ChangePasswordFirstAccessComponent,
    canActivate: [firstAccessGuard],
  },
  {
    path: '',
    redirectTo: landingRedirect,
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: landingRedirect,
  },
];
