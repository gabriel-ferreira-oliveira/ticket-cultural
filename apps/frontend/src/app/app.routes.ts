import { Routes } from '@angular/router';
import { inject } from '@angular/core';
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
import { DashboardOverviewPage } from './pages/painel-indicadores/pages/overview/dashboard-overview-page.component';
import { DashboardEventDetailPage } from './pages/painel-indicadores/pages/event-detail/dashboard-event-detail-page.component';
import { DashboardFiltersPage } from './pages/painel-indicadores/pages/filters/dashboard-filters-page.component';
import { DashboardReportPage } from './pages/painel-indicadores/pages/report/dashboard-report-page.component';
import { authGuard, roleGuard } from './core/auth/auth.guard';
import { AuthService } from './core/auth/auth.service';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'access-denied', component: AccessDeniedComponent },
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
    canActivate: [authGuard],
    children: [
      {
        path: '',
        component: DashboardOverviewPage,
      },
      {
        path: 'eventos/:eventId',
        component: DashboardEventDetailPage,
      },
      {
        path: 'filtros',
        component: DashboardFiltersPage,
      },
      {
        path: 'relatorio',
        component: DashboardReportPage,
      },
    ],
  },
  {
    path: '',
    redirectTo: () => {
      const authService = inject(AuthService);
      if (authService.hasRole('users:read')) {
        return '/admin';
      }
      return authService.hasRole('assentos:read')
        ? '/assentos'
        : '/access-denied';
    },
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: () => {
      const authService = inject(AuthService);
      if (authService.hasRole('users:read')) {
        return '/admin';
      }
      return authService.hasRole('assentos:read')
        ? '/assentos'
        : '/access-denied';
    },
  },
];
