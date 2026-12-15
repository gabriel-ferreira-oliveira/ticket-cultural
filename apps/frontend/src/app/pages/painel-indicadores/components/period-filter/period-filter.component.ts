import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import type { PeriodPreset } from '@repo/utils';
import { UiDateInputComponent } from '../../../../shared/components/ui/date-input.component';
import { isValidIsoDate } from '../../../../shared/utils/date-br.util';
import { PERIOD_PRESETS_LABELS } from '../../dashboard-labels';

@Component({
  selector: 'app-period-filter',
  standalone: true,
  imports: [UiDateInputComponent],
  templateUrl: './period-filter.component.html',
  styleUrl: './period-filter.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PeriodFilterComponent {
  readonly preset = input<PeriodPreset>('SIX_MONTHS');
  readonly startDate = input<string | undefined>(undefined);
  readonly endDate = input<string | undefined>(undefined);
  readonly compact = input(false);

  readonly presetChange = output<PeriodPreset>();
  readonly customApply = output<{ startDate: string; endDate: string }>();

  readonly options = PERIOD_PRESETS_LABELS;
  readonly isCustom = computed(() => this.preset() === 'CUSTOM');
  readonly customStart = linkedSignal(() => this.startDate() ?? '');
  readonly customEnd = linkedSignal(() => this.endDate() ?? '');
  readonly canApplyCustom = computed(
    () =>
      isValidIsoDate(this.customStart()) &&
      isValidIsoDate(this.customEnd()) &&
      this.customStart() <= this.customEnd(),
  );

  selectPreset(preset: PeriodPreset): void {
    this.presetChange.emit(preset);
  }

  updateStart(event: Event): void {
    this.customStart.set((event.target as HTMLInputElement).value);
  }

  updateEnd(event: Event): void {
    this.customEnd.set((event.target as HTMLInputElement).value);
  }

  applyCustom(): void {
    if (!this.canApplyCustom()) {
      return;
    }
    this.customApply.emit({
      startDate: this.customStart(),
      endDate: this.customEnd(),
    });
  }
}
