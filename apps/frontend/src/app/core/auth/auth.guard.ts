import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Router, type CanActivateFn } from '@angular/router';
import { filter, map, take } from 'rxjs';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuth()) {
    return router.parseUrl('/login');
  }

  if (
    authService.isFirstAccessPending() &&
    !state.url.startsWith('/change-password-first-access')
  ) {
    return router.parseUrl('/change-password-first-access');
  }

  return true;
};

export const firstAccessGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuth()) {
    return router.parseUrl('/login');
  }

  return authService.isFirstAccessPending()
    ? true
    : router.parseUrl('/');
};

export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  return authService.isAuth() ? inject(Router).parseUrl('/') : true;
};

export const roleGuard =
  (role: string): CanActivateFn =>
  () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuth()) {
      return router.parseUrl('/login');
    }

    if (authService.isFirstAccessPending()) {
      return router.parseUrl('/change-password-first-access');
    }

    if (authService.rolesLoaded()) {
      return authService.hasRole(role) ? true : router.parseUrl('/access-denied');
    }

    return toObservable(authService.rolesLoaded).pipe(
      filter((loaded) => loaded),
      take(1),
      map(() => (authService.hasRole(role) ? true : router.parseUrl('/access-denied'))),
    );
  };
