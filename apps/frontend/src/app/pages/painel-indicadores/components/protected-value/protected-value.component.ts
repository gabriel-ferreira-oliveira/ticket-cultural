import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { ProtectedCount } from '@repo/utils';

@Component({
  selector: 'app-protected-value',
  standalone: true,
  templateUrl: './protected-value.component.html',
  styleUrl: './protected-value.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProtectedValueComponent {
  readonly value = input<ProtectedCount | null>(null);
  readonly zeroLabel = input('0');
}
