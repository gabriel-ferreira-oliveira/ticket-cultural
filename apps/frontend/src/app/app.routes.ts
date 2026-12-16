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
import {
  authGuard,
  firstAccessGuard,
  guestGuard,
  roleGuard,
} from './core/auth/auth.guard';
import { AuthService } from './core/auth/auth.service';
import { unsavedChangesGuard } from './core/guards/unsaved-changes.guard';
import { OrganizadoresPageComponent } from './pages/organizadores/organizadores-page.component';

export function defaultLanding(authService: AuthService): string {
  if (authService.hasRole('eventos:ver-ativo')) {
    return '/evento-do-dia';
  }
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
  {
    path: 'tv',
    loadComponent: () =>
      import('./pages/tv/tv-page.component').then(
        (module) => module.TvPageComponent,
      ),
    pathMatch: 'full',
  },
  {
    path: 'tv/guiche',
    loadComponent: () =>
      import('./pages/tv/tv-guiche-demo.component').then(
        (module) => module.TvGuicheDemoComponent,
      ),
    canActivate: [authGuard, roleGuard('assentos:read')],
  },
  {
    path: 'perfil',
    component: UsersListComponent,
    canActivate: [authGuard, roleGuard('users:read')],
    canDeactivate: [unsavedChangesGuard],
    data: { perfilProprio: true },
  },
  {
    path: 'admin',
    component: UsersListComponent,
    canActivate: [authGuard, roleGuard('users:read')],
    canDeactivate: [unsavedChangesGuard],
  },
  {
    path: 'users',
    component: UsersListComponent,
    canActivate: [authGuard, roleGuard('users:read')],
    canDeactivate: [unsavedChangesGuard],
  },
  {
    path: 'espectadores',
    loadComponent: () =>
      import('./pages/espectadores/espectadores-page.component').then(
        (module) => module.EspectadoresPageComponent,
      ),
    canActivate: [authGuard, roleGuard('espectadores:buscar')],
    canDeactivate: [unsavedChangesGuard],
  },
  {
    path: 'perfis',
    loadComponent: () =>
      import('./pages/perfis/perfis-page.component').then(
        (module) => module.PerfisPageComponent,
      ),
    canActivate: [authGuard, roleGuard('perfis:read')],
  },
  {
    path: 'organizadores',
    component: OrganizadoresPageComponent,
    canActivate: [authGuard, roleGuard('organizadores:read')],
  },
  {
    path: 'assentos',
    loadComponent: () =>
      import('./pages/assentos/assentos-page.component').then(
        (module) => module.AssentosPageComponent,
      ),
    canActivate: [authGuard, roleGuard('assentos:read')],
    data: { modo: 'estrutura' },
  },
  {
    path: 'estrutura-teatro',
    loadComponent: () =>
      import('./pages/assentos/assentos-page.component').then(
        (module) => module.AssentosPageComponent,
      ),
    canActivate: [authGuard, roleGuard('assentos:read')],
    data: { modo: 'estrutura' },
  },
  {
    path: 'eventos/:eventoId/assentos',
    loadComponent: () =>
      import('./pages/assentos/assentos-page.component').then(
        (module) => module.AssentosPageComponent,
      ),
    canActivate: [authGuard, roleGuard('assentos:read')],
    data: { modo: 'evento' },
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
    loadComponent: () =>
      import('./pages/ingressos/emissao-page.component').then(
        (module) => module.EmissaoPageComponent,
      ),
    canActivate: [authGuard, roleGuard('ingressos:emitir')],
  },
  {
    path: 'ingressos/:id/trocar-assento',
    loadComponent: () =>
      import('./pages/ingressos/troca-assento-page.component').then(
        (module) => module.TrocaAssentoPageComponent,
      ),
    canActivate: [authGuard, roleGuard('ingressos:trocar-assento')],
  },
  {
    path: 'ingressos/:id/comprovante',
    loadComponent: () =>
      import('./pages/ingressos/comprovante-page.component').then(
        (module) => module.ComprovantePageComponent,
      ),
    canActivate: [authGuard, roleGuard('ingressos:read')],
  },
  {
    path: 'ingressos',
    loadComponent: () =>
      import('./pages/ingressos/ingressos-page.component').then(
        (module) => module.IngressosPageComponent,
      ),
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
