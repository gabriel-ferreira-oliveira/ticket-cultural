import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { vi } from 'vitest';
import { DashboardFilterFormComponent } from './dashboard-filter-form.component';

const options = {
  categories: [
    { id: 'c1', name: 'Música' },
    { id: 'c2', name: 'Teatro' },
  ],
  neighborhoods: ['Centro', 'Jardim América'],
  postalCodes: ['29010', '29020'],
};

describe('DashboardFilterFormComponent', () => {
  let fixture: ComponentFixture<DashboardFilterFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardFilterFormComponent, ReactiveFormsModule],
    }).compileComponents();
    fixture = TestBed.createComponent(DashboardFilterFormComponent);
    fixture.componentRef.setInput('filter', { preset: 'SIX_MONTHS' });
  });

  it('renderiza checkboxes de categoria, faixa etária e deficiência', () => {
    fixture.componentRef.setInput('options', options);
    fixture.detectChanges();
    const checkboxes = fixture.nativeElement.querySelectorAll(
      'input[type="checkbox"]',
    );
    // 2 categorias + 6 faixas + 4 tipos de deficiência
    expect(checkboxes).toHaveLength(12);
    expect(fixture.nativeElement.textContent).toContain('Música');
    expect(fixture.nativeElement.textContent).toContain('60 ou mais');
  });

  it('oferece sugestões de bairro e CEP nas listas de opções', () => {
    fixture.componentRef.setInput('options', options);
    fixture.detectChanges();
    const datalists = fixture.nativeElement.querySelectorAll('datalist');
    expect(datalists).toHaveLength(2);
    const neighborhoodValues = [...datalists[0].querySelectorAll('option')].map(
      (option) => (option as HTMLOptionElement).value,
    );
    const postalValues = [...datalists[1].querySelectorAll('option')].map(
      (option) => (option as HTMLOptionElement).value,
    );
    expect(neighborhoodValues).toContain('Jardim América');
    expect(postalValues).toContain('29010');
  });

  it('mostra falha de carregamento das opções e emite retry', () => {
    const spy = vi.fn();
    fixture.componentInstance.retry.subscribe(spy);
    fixture.componentRef.setInput('options', null);
    fixture.componentRef.setInput('optionsFailed', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Não foi possível carregar as opções de filtro',
    );
    const retry = fixture.nativeElement.querySelector('.filter-form__retry');
    retry?.click();
    expect(spy).toHaveBeenCalled();
  });
});
