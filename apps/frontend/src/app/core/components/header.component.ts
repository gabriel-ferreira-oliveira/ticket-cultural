import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { UiDialogService } from '../../shared/components/ui/dialog/ui-dialog.service';
import { HeaderComponent as UiHeaderComponent } from '../../shared/components/layout/header.component';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import { BadgeComponent } from '../../shared/components/ui/badge.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, UiHeaderComponent, ButtonComponent, BadgeComponent],
  template: `
    <ui-header
      [showMenuToggle]="showSidebarToggle()"
      [sidebarCollapsed]="sidebarCollapsed()"
      [toggleTitle]="sidebarCollapsed() ? 'Expandir menu lateral' : 'Recolher menu lateral'"
      (menuToggle)="menuToggle.emit()"
    >
      <a logo routerLink="/" class="ticket-title">
        <span>Ticket Cultural</span>
      </a>

      <nav actions class="flex items-center gap-4">
        @if (authService.isAuth()) {
          <div class="flex items-center gap-3">
            <div class="hidden sm:flex flex-col items-end">
              <span class="text-sm font-medium text-foreground leading-tight">{{
                authService.currentUser()?.nome
              }}</span>
              @if (authService.rolesLoaded()) {
                @if (authService.perfil() === 2) {
                  <ui-badge variant="outline">ADMIN</ui-badge>
                } @else if (authService.perfil() === 1) {
                  <ui-badge variant="outline">FUNCIONÁRIO</ui-badge>
                }
              }
            </div>

            <button ui-button variant="outline" size="sm" (click)="logout()" class="gap-1.5">
              <svg
                class="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                ></path>
              </svg>
              <span>Sair</span>
            </button>
          </div>
        } @else {
          <div class="flex items-center gap-2">
            <a routerLink="/login" ui-button variant="outline">Entrar</a>
          </div>
        }
      </nav>
    </ui-header>
  `,
  styles: [
    `.ticket-title { color: var(--color-foreground); font-size: 1.35rem; font-weight: 600; letter-spacing: -0.01em; text-decoration: none; white-space: nowrap; }`,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  readonly authService = inject(AuthService);
  private readonly dialog = inject(UiDialogService);
  readonly showSidebarToggle = input<boolean>(false);
  readonly sidebarCollapsed = input<boolean>(false);
  readonly menuToggle = output<void>();

  logout(): void {
    this.dialog
      .confirm({
        title: 'Sair da conta',
        message: 'Deseja mesmo sair da conta?',
        confirmText: 'Sair',
        cancelText: 'Cancelar',
      })
      .subscribe((confirmado) => {
        if (confirmado) {
          this.authService.logout();
        }
      });
  }
}
