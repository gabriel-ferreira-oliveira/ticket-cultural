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
      <a logo routerLink="/" class="ticket-brand">
        <span class="ticket-brand__mark" aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1.5a1.5 1.5 0 0 0 0 3V13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1.5a1.5 1.5 0 0 0 0-3V7Z" />
            <path d="M11.5 5v10" stroke-dasharray="2 2" />
          </svg>
        </span>
        <span class="ticket-brand__name">Ticket Cultural</span>
        <span class="ticket-brand__divider hidden sm:inline" aria-hidden="true">/</span>
        <span class="ticket-brand__context hidden sm:inline">Teatro Municipal</span>
      </a>

      <nav actions class="flex items-center gap-3">
        @if (authService.isAuth()) {
          <div class="flex items-center gap-3">
            <div class="hidden sm:flex items-center gap-2">
              <span class="text-sm font-medium text-foreground leading-tight">{{
                authService.currentUser()?.nome
              }}</span>
              @if (authService.rolesLoaded()) {
                @if (authService.perfil() === 2) {
                  <ui-badge variant="secondary">Administrador</ui-badge>
                } @else if (authService.perfil() === 1) {
                  <ui-badge variant="secondary">Funcionário</ui-badge>
                }
              }
            </div>

            <button ui-button variant="outline" size="sm" (click)="logout()" class="h-8 gap-1.5 px-3 text-xs">
              <svg
                class="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.75"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                ></path>
              </svg>
              <span>Sair</span>
            </button>
          </div>
        } @else {
          <div class="flex items-center gap-2">
            <a routerLink="/login" ui-button variant="outline" size="sm">Entrar</a>
          </div>
        }
      </nav>
    </ui-header>
  `,
  styles: [
    `
      .ticket-brand {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: var(--color-foreground);
        text-decoration: none;
        white-space: nowrap;
      }
      .ticket-brand__mark {
        display: inline-flex;
        height: 28px;
        width: 28px;
        align-items: center;
        justify-content: center;
        border-radius: 8px;
        background: var(--color-brand-50);
        color: var(--color-primary);
      }
      .ticket-brand__mark svg {
        height: 16px;
        width: 16px;
      }
      .ticket-brand__name {
        font-size: 15px;
        font-weight: 600;
        letter-spacing: -0.01em;
      }
      .ticket-brand__divider {
        color: var(--color-border);
        font-size: 13px;
      }
      .ticket-brand__context {
        color: var(--color-muted-foreground);
        font-size: 13px;
        font-weight: 400;
      }
    `,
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
