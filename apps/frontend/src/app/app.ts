import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { HeaderComponent } from './core/components/header.component';
import { DashboardRailComponent } from './core/components/dashboard-rail/dashboard-rail.component';
import { AppSidebarComponent } from './core/components/sidebar/app-sidebar.component';
import { AuthService } from './core/auth/auth.service';
import { ShellComponent } from './shared/components/layout/shell.component';
import { ToastComponent } from './shared/components/ui/toast.component';
import { UiLoadingOverlayComponent } from './shared/components/ui/loading-overlay.component';

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'ueg_sidebar_collapsed';
const DESKTOP_BREAKPOINT_PX = 768;

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    HeaderComponent,
    DashboardRailComponent,
    AppSidebarComponent,
    ShellComponent,
    ToastComponent,
    UiLoadingOverlayComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly authService = inject(AuthService);
  readonly sidebarCollapsed = signal<boolean>(this.readCollapsedState());
  readonly mobileSidebarOpen = signal<boolean>(false);

  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private lastAuthenticatedRoute: string | null = null;
  readonly rotaLarga = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(
        (event) =>
          event.urlAfterRedirects.startsWith('/assentos') ||
          event.urlAfterRedirects.startsWith('/dashboard') ||
          event.urlAfterRedirects.startsWith('/tv/guiche'),
      ),
      startWith(
        this.router.url.startsWith('/assentos') ||
          this.router.url.startsWith('/dashboard') ||
          this.router.url.startsWith('/tv/guiche'),
      ),
    ),
    {
      initialValue:
        this.router.url.startsWith('/assentos') ||
        this.router.url.startsWith('/dashboard') ||
        this.router.url.startsWith('/tv/guiche'),
    },
  );

  readonly rotaTv = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.split('?')[0] === '/tv'),
      startWith(this.router.url.split('?')[0] === '/tv'),
    ),
    { initialValue: this.router.url.split('?')[0] === '/tv' },
  );

  readonly rotaLogin = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.split('?')[0] === '/login'),
      startWith(this.router.url.split('?')[0] === '/login'),
    ),
    { initialValue: this.router.url.split('?')[0] === '/login' },
  );

  readonly rotaDashboard = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.startsWith('/dashboard')),
      startWith(this.router.url.startsWith('/dashboard')),
    ),
    { initialValue: this.router.url.startsWith('/dashboard') },
  );

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        const currentPath = event.urlAfterRedirects.split('?')[0] ?? '';
        if (!this.authService.isAuth() || currentPath === '/login') {
          this.lastAuthenticatedRoute = null;
          return;
        }

        if (
          this.lastAuthenticatedRoute !== null &&
          this.lastAuthenticatedRoute !== currentPath
        ) {
          this.collapseSidebar();
        }
        this.lastAuthenticatedRoute = currentPath;
      });
  }

  toggleSidebar(): void {
    if (typeof window !== 'undefined' && window.innerWidth < DESKTOP_BREAKPOINT_PX) {
      this.mobileSidebarOpen.update((v) => !v);
      return;
    }

    this.sidebarCollapsed.update((prev) => {
      const next = !prev;
      this.persistCollapsedState(next);
      return next;
    });
  }

  collapseSidebar(): void {
    this.mobileSidebarOpen.set(false);
    if (!this.sidebarCollapsed()) {
      this.sidebarCollapsed.set(true);
      this.persistCollapsedState(true);
    }
  }

  closeMobileSidebar(): void {
    this.mobileSidebarOpen.set(false);
  }

  private readCollapsedState(): boolean {
    try {
      if (typeof localStorage === 'undefined') {
        return false;
      }
      return localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  private persistCollapsedState(collapsed: boolean): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(collapsed));
      }
    } catch {
      // Ignore storage errors
    }
  }
}
