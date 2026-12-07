import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, firstValueFrom, take } from 'rxjs';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { ForgotPasswordComponent } from './pages/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './pages/reset-password/reset-password.component';
import { AccessDeniedComponent } from './pages/access-denied/access-denied.component';
import { UsersListComponent } from './pages/admin/users-list.component';
import { CategoriasPageComponent } from './pages/categorias/categorias-page.component';
import { PerfisPageComponent } from './pages/perfis/perfis-page.component';
import { FilmesPageComponent } from './pages/filmes/filmes-page.component';
import { AssentosPageComponent } from './pages/assentos/assentos-page.component';
import { TvPageComponent } from './pages/tv/tv-page.component';
import { TvGuicheDemoComponent } from './pages/tv/tv-guiche-demo.component';
import { authGuard, roleGuard } from './core/auth/auth.guard';
import { AuthService } from './core/auth/auth.service';

function defaultLanding(authService: AuthService): string {
  if (authService.hasRole('users:read')) {
    return '/admin';
  }
  if (authService.hasRole('assentos:read')) {
    return '/assentos';
  }
  if (authService.hasRole('dashboard:read')) {
    return '/dashboard';
  }
  return '/access-denied';
}

function landingRedirect(): Promise<string> {
  const authService = inject(AuthService);
  if (!authService.isAuth()) {
    return Promise.resolve('/access-denied');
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
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'access-denied', component: AccessDeniedComponent },
  { path: 'tv', component: TvPageComponent, pathMatch: 'full' },
  {
    path: 'tv/guiche',
    component: TvGuicheDemoComponent,
    canActivate: [authGuard, roleGuard('assentos:read')],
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
    path: 'perfis',
    component: PerfisPageComponent,
    canActivate: [authGuard, roleGuard('perfis:read')],
  },
  {
    path: 'categorias',
    component: CategoriasPageComponent,
    canActivate: [authGuard, roleGuard('categorias:read')],
  },
  {
    path: 'filmes',
    component: FilmesPageComponent,
    canActivate: [authGuard, roleGuard('filmes:read')],
  },
  {
    path: 'assentos',
    component: AssentosPageComponent,
    canActivate: [authGuard, roleGuard('assentos:read')],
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
    path: '',
    redirectTo: landingRedirect,
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: landingRedirect,
  },
];
