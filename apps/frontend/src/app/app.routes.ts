import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { LoginComponent } from './pages/login/login.component';
import { ForgotPasswordComponent } from './pages/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './pages/reset-password/reset-password.component';
import { AccessDeniedComponent } from './pages/access-denied/access-denied.component';
import { UsersListComponent } from './pages/admin/users-list.component';
import { PerfisPageComponent } from './pages/perfis/perfis-page.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { authGuard, guestGuard, roleGuard } from './core/auth/auth.guard';
import { AuthService } from './core/auth/auth.service';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'access-denied', component: AccessDeniedComponent },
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
    path: 'perfis',
    component: PerfisPageComponent,
    canActivate: [authGuard, roleGuard('perfis:read')],
  },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [authGuard],
  },
  {
    path: '',
    redirectTo: () => {
      const authService = inject(AuthService);
      return authService.hasRole('users:read') ? '/users' : '/dashboard';
    },
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: () => {
      const authService = inject(AuthService);
      return authService.hasRole('users:read') ? '/users' : '/dashboard';
    },
  },
];
