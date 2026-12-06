import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProtectedValueComponent } from './protected-value.component';

describe('ProtectedValueComponent', () => {
  let fixture: ComponentFixture<ProtectedValueComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProtectedValueComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ProtectedValueComponent);
  });

  it('exibe o valor quando não há supressão', () => {
    fixture.componentRef.setInput('value', {
      value: 7,
      suppressed: false,
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('7');
  });

  it('exibe menos de 5 quando o grupo é pequeno', () => {
    fixture.componentRef.setInput('value', {
      value: null,
      suppressed: true,
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('menos de 5');
  });
});
