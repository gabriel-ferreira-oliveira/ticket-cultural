import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
} from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import { SidebarIconComponent } from '../sidebar/sidebar-icon.component';

@Component({
  selector: 'app-dashboard-rail',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, SidebarIconComponent],
  templateUrl: './dashboard-rail.component.html',
  styleUrl: './dashboard-rail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardRailComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  readonly canSeeSeats = computed(() =>
    this.authService.hasRole('assentos:read'),
  );

  readonly canSeeAdmin = computed(
    () =>
      this.authService.hasRole('users:read') ||
      this.authService.hasRole('perfis:read'),
  );

  readonly adminRoute = computed(() =>
    this.authService.hasRole('users:read') ? '/admin' : '/perfis',
  );

  readonly eventDetailActive = computed(() =>
    this.currentUrl().startsWith('/dashboard/eventos'),
  );

  readonly currentUserName = computed(
    () => this.authService.currentUser()?.nome ?? 'Usuário',
  );

  logout(): void {
    this.authService.logout();
  }
}
