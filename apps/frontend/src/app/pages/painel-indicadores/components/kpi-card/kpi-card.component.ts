import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const RING_RADIUS = 40;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

@Component({
  selector: 'app-kpi-card',
  standalone: true,
  templateUrl: './kpi-card.component.html',
  styleUrl: './kpi-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KpiCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly caption = input<string>('');
  readonly tone = input<'default' | 'accent'>('default');
  readonly variant = input<'plain' | 'ring' | 'ticks'>('plain');
  readonly percent = input<number | null>(null);
  readonly tickPercent = input<number | null>(null);
  readonly tickTone = input<'blue' | 'green'>('blue');
  readonly tickCount = input(36);

  readonly ringDash = computed(() => {
    const percent = this.clamp(this.percent() ?? 0);
    const filled = (RING_CIRCUMFERENCE * percent) / 100;
    return `${filled.toFixed(2)} ${RING_CIRCUMFERENCE.toFixed(2)}`;
  });

  readonly showRingProgress = computed(() => (this.percent() ?? 0) > 0);

  readonly ticks = computed(() =>
    Array.from({ length: this.tickCount() }, (_, index) => index),
  );

  readonly filledTicks = computed(() => {
    const percent = this.tickPercent();
    if (percent === null || percent === undefined) {
      return 0;
    }
    return Math.round((this.clamp(percent) / 100) * this.tickCount());
  });

  private clamp(value: number): number {
    return Math.min(100, Math.max(0, value));
  }
}
