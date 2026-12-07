import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DistributionBarsComponent } from './distribution-bars.component';

describe('DistributionBarsComponent', () => {
  let fixture: ComponentFixture<DistributionBarsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DistributionBarsComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(DistributionBarsComponent);
  });

  it('exibe menos de 5 e mantém a tabela alternativa', () => {
    fixture.componentRef.setInput('items', [
      {
        label: 'Visual',
        count: { value: null, suppressed: true },
      },
      {
        label: 'Auditiva',
        count: { value: 6, suppressed: false },
      },
    ]);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('menos de 5');
    expect(text).toContain('Ver dados em tabela');
    expect(text).toContain('Auditiva');
  });

  it('mostra mensagem quando não há itens', () => {
    fixture.componentRef.setInput('items', []);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Sem dados para o período',
    );
  });
});
