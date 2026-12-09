import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  input,
  signal,
} from '@angular/core';

export interface CardMenuItem {
  id: string;
  label: string;
  variant?: 'default' | 'destructive';
  disabled?: boolean;
  disabledTooltip?: string;
  handler: () => void;
}

@Component({
  selector: 'ui-card-menu',
  standalone: true,
  templateUrl: './ui-card-menu.component.html',
  styleUrl: './ui-card-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UiCardMenuComponent {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly items = input.required<readonly CardMenuItem[]>();
  readonly ariaLabel = input<string>('Mais opções');
  readonly open = signal<boolean>(false);

  toggle(event: MouseEvent): void {
    event.stopPropagation();
    this.open.update((current) => !current);
  }

  selectItem(item: CardMenuItem, event: MouseEvent): void {
    event.stopPropagation();
    if (item.disabled) {
      return;
    }
    this.open.set(false);
    item.handler();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) {
      return;
    }
    const target = event.target as Node | null;
    if (target && !this.elementRef.nativeElement.contains(target)) {
      this.open.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.open()) {
      this.open.set(false);
    }
  }
}
