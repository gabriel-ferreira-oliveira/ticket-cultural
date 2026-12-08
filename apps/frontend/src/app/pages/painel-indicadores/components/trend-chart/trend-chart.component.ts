import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import type { TrendPoint } from '@repo/utils';

interface ChartPoint {
  x: number;
  y: number;
  value: number;
  label: string;
}

interface ChartBar extends ChartPoint {
  width: number;
  height: number;
}

const WIDTH = 400;
const HEIGHT = 190;
const PADDING = { top: 18, right: 14, bottom: 26, left: 32 };
const PLOT_WIDTH = WIDTH - PADDING.left - PADDING.right;
const PLOT_HEIGHT = HEIGHT - PADDING.top - PADDING.bottom;

@Component({
  selector: 'app-trend-chart',
  standalone: true,
  templateUrl: './trend-chart.component.html',
  styleUrl: './trend-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrendChartComponent {
  readonly trend = input.required<TrendPoint[]>();
  readonly previousYear = input<TrendPoint[] | null>(null);
  readonly kind = input<'bars' | 'lines'>('lines');

  readonly width = WIDTH;
  readonly height = HEIGHT;
  readonly padding = PADDING;
  readonly plotWidth = PLOT_WIDTH;
  readonly plotHeight = PLOT_HEIGHT;
  readonly gridValues = [0, 25, 50, 75, 100];

  readonly hasData = computed(() => this.trend().length > 0);
  readonly currentPoints = computed(() =>
    this.toPoints(this.trend()),
  );
  readonly currentBars = computed(() => this.toBars(this.trend()));
  readonly previousPoints = computed(() =>
    this.toPoints(this.previousYear() ?? []),
  );
  readonly currentLine = computed(() =>
    this.toPolyline(this.currentPoints()),
  );
  readonly previousLine = computed(() =>
    this.toPolyline(this.previousPoints()),
  );
  readonly currentArea = computed(() => this.toArea(this.currentPoints()));

  readonly chartLabel = computed(() => {
    const values = this.trend()
      .map((point) => this.formatRate(point.occupancyRate))
      .join(', ');
    return values
      ? `Evolução da taxa de ocupação: ${values}.`
      : 'Sem dados de evolução da ocupação.';
  });

  x(index: number, count: number): number {
    if (count <= 1) {
      return PADDING.left + PLOT_WIDTH / 2;
    }
    return PADDING.left + (index / (count - 1)) * PLOT_WIDTH;
  }

  y(value: number | null): number {
    const normalized = Math.min(100, Math.max(0, value ?? 0));
    return PADDING.top + PLOT_HEIGHT - (normalized / 100) * PLOT_HEIGHT;
  }

  gridY(value: number): number {
    return this.y(value);
  }

  formatRate(value: number | null): string {
    return value === null
      ? 'sem dados'
      : `${value.toFixed(1).replace('.', ',')}%`;
  }

  private toPoints(points: TrendPoint[]): ChartPoint[] {
    return points.map((point, index) => ({
      x: this.x(index, points.length),
      y: this.y(point.occupancyRate),
      value: point.occupancyRate ?? 0,
      label: this.formatBucket(point.bucketStart, point.granularity),
    }));
  }

  private toBars(points: TrendPoint[]): ChartBar[] {
    const width = Math.max(
      6,
      Math.min(34, (PLOT_WIDTH / Math.max(1, points.length)) * 0.5),
    );
    const maxX = WIDTH - PADDING.right - width;
    return points.map((point, index) => {
      const y = this.y(point.occupancyRate);
      const x = Math.min(
        maxX,
        Math.max(PADDING.left, this.x(index, points.length) - width / 2),
      );
      return {
        x,
        y,
        value: point.occupancyRate ?? 0,
        label: this.formatBucket(point.bucketStart, point.granularity),
        width,
        height: Math.max(0, PADDING.top + PLOT_HEIGHT - y),
      };
    });
  }

  private toPolyline(points: ChartPoint[]): string {
    return points.map((point) => `${point.x},${point.y}`).join(' ');
  }

  private toArea(points: ChartPoint[]): string {
    if (points.length < 2) {
      return '';
    }
    const baseline = PADDING.top + PLOT_HEIGHT;
    const line = points.map((point) => `${point.x} ${point.y}`).join(' L ');
    const last = points[points.length - 1];
    return `M ${points[0].x} ${baseline} L ${line} L ${last.x} ${baseline} Z`;
  }

  private formatBucket(
    bucketStart: string,
    granularity: TrendPoint['granularity'],
  ): string {
    const date = new Date(`${bucketStart}T12:00:00Z`);
    if (granularity === 'WEEK') {
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        timeZone: 'UTC',
      }).format(date);
    }
    return new Intl.DateTimeFormat('pt-BR', {
      month: 'short',
      timeZone: 'UTC',
    })
      .format(date)
      .replace('.', '');
  }
}
