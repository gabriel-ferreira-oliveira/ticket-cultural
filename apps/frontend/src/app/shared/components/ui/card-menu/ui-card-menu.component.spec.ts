import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { type CardMenuItem, UiCardMenuComponent } from './ui-card-menu.component';

describe('UiCardMenuComponent', () => {
  it('abre o menu, executa a ação selecionada e fecha em seguida', () => {
    const onEdit = vi.fn();
    const items: CardMenuItem[] = [
      { id: 'edit', label: 'Editar', handler: onEdit },
      {
        id: 'delete',
        label: 'Excluir',
        variant: 'destructive',
        disabled: true,
        handler: vi.fn(),
      },
    ];

    const fixture = TestBed.createComponent(UiCardMenuComponent);
    fixture.componentRef.setInput('items', items);
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector(
      '[data-testid="card-menu-trigger"]',
    ) as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="card-menu-panel"]'),
    ).toBeTruthy();

    const editBtn = fixture.nativeElement.querySelector(
      '[data-testid="card-menu-item-edit"]',
    ) as HTMLButtonElement;
    editBtn.click();
    fixture.detectChanges();

    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(
      fixture.nativeElement.querySelector('[data-testid="card-menu-panel"]'),
    ).toBeNull();
  });

  it('fecha ao pressionar Escape', () => {
    const fixture = TestBed.createComponent(UiCardMenuComponent);
    fixture.componentRef.setInput('items', [
      { id: 'a', label: 'Ação', handler: vi.fn() },
    ]);
    fixture.detectChanges();

    fixture.componentInstance.open.set(true);
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(fixture.componentInstance.open()).toBe(false);
  });
});
