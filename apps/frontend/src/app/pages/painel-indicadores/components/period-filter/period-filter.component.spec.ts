import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { PeriodFilterComponent } from './period-filter.component';

describe('PeriodFilterComponent', () => {
  let fixture: ComponentFixture<PeriodFilterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PeriodFilterComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(PeriodFilterComponent);
    fixture.componentRef.setInput('preset', 'SIX_MONTHS');
    fixture.detectChanges();
  });

  it('emite o preset selecionado', () => {
    const spy = vi.fn();
    fixture.componentInstance.presetChange.subscribe(spy);
    fixture.componentInstance.selectPreset('ONE_MONTH');
    expect(spy).toHaveBeenCalledWith('ONE_MONTH');
  });

  it('emite o período personalizado quando as datas são válidas', () => {
    const spy = vi.fn();
    fixture.componentInstance.customApply.subscribe(spy);
    fixture.componentInstance.customStart.set('2026-06-01');
    fixture.componentInstance.customEnd.set('2026-06-30');
    fixture.componentInstance.applyCustom();
    expect(spy).toHaveBeenCalledWith({
      startDate: '2026-06-01',
      endDate: '2026-06-30',
    });
  });

  it('não emite período personalizado inválido', () => {
    const spy = vi.fn();
    fixture.componentInstance.customApply.subscribe(spy);
    fixture.componentInstance.customStart.set('2026-07-01');
    fixture.componentInstance.customEnd.set('2026-06-30');
    fixture.componentInstance.applyCustom();
    expect(spy).not.toHaveBeenCalled();
  });
});
