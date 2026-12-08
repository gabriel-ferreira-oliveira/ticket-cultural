import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { TicketCulturalLogoComponent } from './ticket-cultural-logo.component';

describe('TicketCulturalLogoComponent', () => {
  let fixture: ComponentFixture<TicketCulturalLogoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TicketCulturalLogoComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TicketCulturalLogoComponent);
    fixture.detectChanges();
  });

  it('renders the SVG with spec viewBox and accessible label', () => {
    const svg = fixture.nativeElement.querySelector('svg') as SVGSVGElement;
    expect(svg).toBeTruthy();
    expect(svg.getAttribute('viewBox')).toBe('-8 -30 600 218');
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Ticket Cultural – logo animado');
  });

  it('renders all 14 letters of TICKET CULTURAL with staggered 40ms offsets', () => {
    const letters = Array.from(
      fixture.nativeElement.querySelectorAll('tspan.tc-logo__letter'),
    ) as SVGTSpanElement[];

    expect(letters.map((el) => el.textContent).join('')).toBe('TICKETCULTURAL');
    expect(letters).toHaveLength(14);
    expect(letters[0].style.getPropertyValue('--tc-o')).toBe('0ms');
    expect(letters[5].style.getPropertyValue('--tc-o')).toBe('200ms');
    expect(letters[6].style.getPropertyValue('--tc-o')).toBe('240ms');
    expect(letters[13].style.getPropertyValue('--tc-o')).toBe('520ms');
  });

  it('draws the emitter machine after T and C groups so tickets emerge from underneath', () => {
    const svg = fixture.nativeElement.querySelector('svg') as SVGSVGElement;
    const topLevelGroups = Array.from(svg.children).filter(
      (el) => el.tagName.toLowerCase() === 'g',
    );

    expect(topLevelGroups.map((el) => el.getAttribute('class'))).toEqual([
      'tc-logo__tw',
      'tc-logo__cw',
      'tc-logo__mw',
    ]);
  });

  it('applies theme, custom perforation background color, and static mode inputs', () => {
    fixture.componentRef.setInput('theme', 'dark');
    fixture.componentRef.setInput('backgroundColor', '#0f1524');
    fixture.componentRef.setInput('animated', false);
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector('.tc-logo') as HTMLElement;
    expect(wrapper.getAttribute('data-theme')).toBe('dark');
    expect(wrapper.style.getPropertyValue('--tc-bg')).toBe('#0f1524');
    expect(wrapper.classList.contains('tc-logo--static')).toBe(true);
  });
});
