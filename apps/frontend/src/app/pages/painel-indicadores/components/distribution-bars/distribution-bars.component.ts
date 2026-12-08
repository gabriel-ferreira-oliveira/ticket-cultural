import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import type { ProtectedCount } from '@repo/utils';
import { ProtectedValueComponent } from '../protected-value/protected-value.component';

export interface DistributionItem {
  label: string;
  count: ProtectedCount;
}

@Component({
  selector: 'app-distribution-bars',
  standalone: true,
  imports: [ProtectedValueComponent],
  templateUrl: './distribution-bars.component.html',
  styleUrl: './distribution-bars.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DistributionBarsComponent {
  readonly items = input.required<DistributionItem[]>();
  readonly tone = input<'blue' | 'green'>('blue');
  readonly emptyMessage = input('Sem dados para o período.');

  readonly maxValue = computed(() =>
    Math.max(
      1,
      ...this.items().map((item) => item.count.value ?? 0),
    ),
  );

  width(value: number | null): number {
    if (value === null) {
      return 0;
    }
    return Math.max(2, (value / this.maxValue()) * 100);
  }
}
