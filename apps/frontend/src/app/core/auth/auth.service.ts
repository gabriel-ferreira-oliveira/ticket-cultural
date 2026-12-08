import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, switchMap, tap } from 'rxjs/operators';
import { PageResult } from '@repo/utils';
import { environment } from '../../../environments/environment';

export interface User {
  id: string;
  email: string;
  nome: string;
  exigeAlteracaoSenha?: boolean;
  ativo?: boolean;
  perfis?: { id: string; nome: string }[];
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private apiUrl = `${environment.apiUrl}/auth`;
  private usersApiUrl = `${environment.apiUrl}/users`;

  // State using Signals
  private currentUserSignal = signal<User | null>(null);
  private rolesSignal = signal<string[]>([]);
  private rolesLoadedSignal = signal<boolean>(false);
  private perfilSignal = signal < 1 | 2 | null>(null);

  // Exposed reactive state
  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly roles = this.rolesSignal.asReadonly();
  readonly rolesLoaded = this.rolesLoadedSignal.asReadonly();
  readonly isAuth = computed(() => !!this.currentUserSignal());
  readonly perfil = this.perfilSignal.asReadonly();
  readonly isFirstAccessPending = computed(
    () => this.currentUserSignal()?.exigeAlteracaoSenha === true,
  );

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('auth:session-expired', () => {
        this.sessionExpired();
      });
    }
    this.loadToken();
  }

  hasRole(role: string): boolean {
    return this.rolesSignal().includes(role);
  }

  loadRoles(): Observable<string[]> {
      this.rolesLoadedSignal.set(false);
  this.perfilSignal.set(null);

    return this.http
      .get<{ roles: string[]; perfil: 1 | 2 | null }>(
        `${this.apiUrl}/me/roles`,
      )
      .pipe(
        tap((res) => {
          this.rolesSignal.set(res.roles);
          this.perfilSignal.set(res.perfil);
          this.rolesLoadedSignal.set(true);
        }),
        map((res) => res.roles),
      );
  }

  private extractUserFromToken(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.exp * 1000 > Date.now()) {
        this.currentUserSignal.set({
          id: payload.sub,
          email: payload.email,
          nome: payload.nome,
          exigeAlteracaoSenha: payload.exigeAlteracaoSenha === true,
        });
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  private loadToken(): void {
    const token = localStorage.getItem('access_token');
    if (token) {
      if (this.extractUserFromToken(token)) {
        if (this.isFirstAccessPending()) {
          this.rolesSignal.set([]);
          this.rolesLoadedSignal.set(true);
          return;
        }
        this.loadRoles().subscribe({
          error: () => this.clearSession()
        })
      } else {
        this.clearSession();
      }
    }
  }

  login(credentials: { email?: string | null; senha?: string | null } | Record<string, unknown>): Observable<{ exigeAlteracaoSenha: boolean }> {
    return this.http.post<{ access_token: string, exigeAlteracaoSenha: boolean }>(`${this.apiUrl}/login`, credentials).pipe(
      tap(res => {
        localStorage.setItem('access_token', res.access_token);
        this.extractUserFromToken(res.access_token);
      }),
      switchMap((res) => {
        if (res.exigeAlteracaoSenha) {
          this.rolesSignal.set([]);
          this.rolesLoadedSignal.set(true);
          return of({ exigeAlteracaoSenha: true });
        }

        return this.loadRoles().pipe(
          map(() => ({ exigeAlteracaoSenha: false }))
        );
      })
    );
  }

  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/forgot-password`, { email });
  }

  verifyRecoveryCode(
    email: string,
    codigo: string,
  ): Observable<{ valido: true; expiraEm: string }> {
    return this.http.post<{ valido: true; expiraEm: string }>(
      `${this.apiUrl}/verify-recovery-code`,
      { email, codigo },
    );
  }

  resetPassword(data: {
    email: string;
    codigo: string;
    novaSenha: string;
    confirmarNovaSenha: string;
  }): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/reset-password`,
      data,
    );
  }

  logout(): void {
    const token = localStorage.getItem('access_token');
    if (token) {
      this.http
        .post(`${this.apiUrl}/logout`, {})
        .subscribe({ error: () => undefined });
    }
    this.clearSession();
  }

  sessionExpired(): void {
    this.clearSession();
  }

  private clearSession(): void {
    localStorage.removeItem('access_token');
    this.currentUserSignal.set(null);
    this.rolesSignal.set([]);
    this.perfilSignal.set(null);
    this.rolesLoadedSignal.set(false);
    void this.router.navigate(['/login']);
  }

  // Administrative methods
  getUsers(): Observable<User[]> {
    return this.http.get<PageResult<User>>(`${this.usersApiUrl}?limit=5000`).pipe(
      map(res => res.items)
    );
  }

  activateUser(id: string): Observable<User> {
    return this.http.patch<User>(`${this.usersApiUrl}/${id}/activate`, {});
  }

  changePasswordFirstAccess(
    novaSenha: string,
    confirmarNovaSenha?: string,
  ): Observable<{
    message: string;
    access_token: string;
    exigeAlteracaoSenha: false;
  }> {
    return this.http.post<{
      message: string;
      access_token: string;
      exigeAlteracaoSenha: false;
    }>(`${this.apiUrl}/change-password-first-access`, {
      novaSenha,
      confirmarNovaSenha,
    });
  }

  applyAccessToken(token: string): boolean {
    if (!this.extractUserFromToken(token)) {
      return false;
    }

    localStorage.setItem('access_token', token);
    return true;
  }

  resetUserPassword(id: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.usersApiUrl}/${id}/reset-password`, {});
  }
}
