import { TestBed } from '@angular/core/testing';
import type { TrendPoint } from '@repo/utils';
import { TrendChartComponent } from './trend-chart.component';

const months = ['06', '07', '08', '09', '10', '11'];

function trend(): TrendPoint[] {
  return months.map((month, index) => ({
    bucketStart: `2026-${month}-01`,
    granularity: 'MONTH',
    occupancyRate: 40 + index * 5,
  }));
}

describe('TrendChartComponent', () => {
  it('mantém as barras dentro da área do gráfico, sem invadir o eixo Y', async () => {
    await TestBed.configureTestingModule({
      imports: [TrendChartComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(TrendChartComponent);
    fixture.componentRef.setInput('trend', trend());
    fixture.detectChanges();

    const bars = fixture.componentInstance.currentBars();
    expect(bars).toHaveLength(months.length);
    expect(bars[0].x).toBeGreaterThanOrEqual(
      fixture.componentInstance.padding.left,
    );
    const last = bars[bars.length - 1];
    expect(last.x + last.width).toBeLessThanOrEqual(
      fixture.componentInstance.width -
        fixture.componentInstance.padding.right,
    );
  });
});
