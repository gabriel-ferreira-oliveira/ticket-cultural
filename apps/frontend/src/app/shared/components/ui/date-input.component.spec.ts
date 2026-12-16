import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { UiDateInputComponent } from './date-input.component';

@Component({
  standalone: true,
  imports: [UiDateInputComponent, ReactiveFormsModule],
  template: `
    <ui-date-input
      inputTestId="signal-date"
      [value]="sigValue()"
      [disabled]="sigDisabled()"
      (valueChange)="sigValue.set($event)"
    />
    <ui-date-input
      inputTestId="form-date"
      [formControl]="ctrl"
    />
  `,
})
class TestHostComponent {
  readonly sigValue = signal('2026-12-15');
  readonly sigDisabled = signal(false);
  readonly ctrl = new FormControl<string>('2026-12-20', { nonNullable: true });
}

describe('UiDateInputComponent', () => {
  it('exibe dd/mm/aaaa, aplica máscara ao digitar e emite ISO no modo signal e FormControl', () => {
    TestBed.configureTestingModule({ imports: [TestHostComponent] });
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const sigInput = host.querySelector(
      '[data-testid="signal-date"]',
    ) as HTMLInputElement;
    const formInput = host.querySelector(
      '[data-testid="form-date"]',
    ) as HTMLInputElement;

    expect(sigInput.type).toBe('text');
    expect(sigInput.value).toBe('15/12/2026');
    expect(formInput.value).toBe('20/12/2026');

    sigInput.value = '05012027';
    sigInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(sigInput.value).toBe('05/01/2027');
    expect(fixture.componentInstance.sigValue()).toBe('2027-01-05');

    formInput.value = '31022026';
    formInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(formInput.value).toBe('31/02/2026');
    expect(fixture.componentInstance.ctrl.value).toBe('31/02/2026');

    const nativePickers = host.querySelectorAll('input[type="date"]');
    const secondPicker = nativePickers[1] as HTMLInputElement;
    secondPicker.value = '2026-12-25';
    secondPicker.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(formInput.value).toBe('25/12/2026');
    expect(fixture.componentInstance.ctrl.value).toBe('2026-12-25');

    fixture.componentInstance.sigDisabled.set(true);
    fixture.detectChanges();
    expect(sigInput.disabled).toBe(true);
  });
});
