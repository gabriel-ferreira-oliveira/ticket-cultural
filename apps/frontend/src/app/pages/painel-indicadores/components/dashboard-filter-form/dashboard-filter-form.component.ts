import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  output,
  untracked,
} from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  AGE_BANDS,
  DISABILITY_TYPES,
  type AgeBand,
  type DashboardFilter,
  type DashboardFilterOptions,
  type DisabilityType,
  type PeriodPreset,
} from '@repo/utils';
import { ButtonComponent } from '../../../../shared/components/ui/button.component';
import {
  AGE_BAND_LABELS,
  DISABILITY_LABELS,
} from '../../dashboard-labels';
import { PeriodFilterComponent } from '../period-filter/period-filter.component';

@Component({
  selector: 'app-dashboard-filter-form',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonComponent, PeriodFilterComponent],
  templateUrl: './dashboard-filter-form.component.html',
  styleUrl: './dashboard-filter-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardFilterFormComponent {
  private readonly formBuilder = inject(FormBuilder);

  readonly filter = input.required<DashboardFilter>();
  readonly options = input<DashboardFilterOptions | null>(null);
  readonly optionsFailed = input(false);
  readonly compact = input(false);

  readonly apply = output<DashboardFilter>();
  readonly clear = output<void>();
  readonly retry = output<void>();

  readonly ageBands = AGE_BANDS;
  readonly disabilityTypes = DISABILITY_TYPES;
  readonly ageBandLabels = AGE_BAND_LABELS;
  readonly disabilityLabels = DISABILITY_LABELS;

  readonly form = this.formBuilder.group({
    preset: this.formBuilder.nonNullable.control<PeriodPreset>('SIX_MONTHS'),
    startDate: this.formBuilder.nonNullable.control(''),
    endDate: this.formBuilder.nonNullable.control(''),
    categoryIds: this.formBuilder.nonNullable.control<string[]>([]),
    ageBands: this.formBuilder.nonNullable.control<AgeBand[]>([]),
    neighborhoods: this.formBuilder.nonNullable.control(''),
    postalCodes: this.formBuilder.nonNullable.control(''),
    disabilityTypes: this.formBuilder.nonNullable.control<DisabilityType[]>([]),
  });

  constructor() {
    effect(() => {
      const value = this.filter();
      untracked(() => this.patchForm(value));
    });
  }

  retryOptions(): void {
    this.retry.emit();
  }

  onPresetChange(preset: PeriodPreset): void {
    this.form.controls.preset.setValue(preset);
    if (preset !== 'CUSTOM') {
      this.form.controls.startDate.setValue('');
      this.form.controls.endDate.setValue('');
    }
    this.applyFilters();
  }

  onCustomApply(period: { startDate: string; endDate: string }): void {
    this.form.controls.preset.setValue('CUSTOM');
    this.form.controls.startDate.setValue(period.startDate);
    this.form.controls.endDate.setValue(period.endDate);
    this.applyFilters();
  }

  onCategoryCheck(event: Event, categoryId: string): void {
    this.toggleCategory(categoryId, (event.target as HTMLInputElement).checked);
  }

  onAgeBandCheck(event: Event, ageBand: AgeBand): void {
    this.toggleAgeBand(ageBand, (event.target as HTMLInputElement).checked);
  }

  onDisabilityCheck(event: Event, type: DisabilityType): void {
    this.toggleDisability(type, (event.target as HTMLInputElement).checked);
  }

  toggleCategory(categoryId: string, checked: boolean): void {
    const current = this.form.controls.categoryIds.value;
    this.form.controls.categoryIds.setValue(
      checked
        ? [...new Set([...current, categoryId])]
        : current.filter((item) => item !== categoryId),
    );
  }

  toggleAgeBand(ageBand: AgeBand, checked: boolean): void {
    const current = this.form.controls.ageBands.value;
    this.form.controls.ageBands.setValue(
      checked
        ? [...new Set([...current, ageBand])]
        : current.filter((item) => item !== ageBand),
    );
  }

  toggleDisability(type: DisabilityType, checked: boolean): void {
    const current = this.form.controls.disabilityTypes.value;
    this.form.controls.disabilityTypes.setValue(
      checked
        ? [...new Set([...current, type])]
        : current.filter((item) => item !== type),
    );
  }

  setSingleCategory(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.form.controls.categoryIds.setValue(value ? [value] : []);
  }

  setSingleAgeBand(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as AgeBand | '';
    this.form.controls.ageBands.setValue(value ? [value] : []);
  }

  applyFilters(): void {
    const value = this.form.getRawValue();
    if (value.preset === 'CUSTOM') {
      if (!value.startDate || !value.endDate || value.startDate > value.endDate) {
        return;
      }
    }
    this.apply.emit({
      preset: value.preset,
      startDate: value.preset === 'CUSTOM' ? value.startDate : undefined,
      endDate: value.preset === 'CUSTOM' ? value.endDate : undefined,
      categoryIds: value.categoryIds.length ? value.categoryIds : undefined,
      ageBands: value.ageBands.length ? value.ageBands : undefined,
      neighborhoods: this.split(value.neighborhoods),
      postalCodes: this.split(value.postalCodes),
      disabilityTypes: value.disabilityTypes.length
        ? value.disabilityTypes
        : undefined,
    });
  }

  clearFilters(): void {
    this.form.reset({
      preset: 'SIX_MONTHS',
      startDate: '',
      endDate: '',
      categoryIds: [],
      ageBands: [],
      neighborhoods: '',
      postalCodes: '',
      disabilityTypes: [],
    });
    this.clear.emit();
  }

  isCategorySelected(categoryId: string): boolean {
    return this.form.controls.categoryIds.value.includes(categoryId);
  }

  isAgeBandSelected(ageBand: AgeBand): boolean {
    return this.form.controls.ageBands.value.includes(ageBand);
  }

  isDisabilitySelected(type: DisabilityType): boolean {
    return this.form.controls.disabilityTypes.value.includes(type);
  }

  firstCategory(): string {
    return this.form.controls.categoryIds.value[0] ?? '';
  }

  firstAgeBand(): string {
    return this.form.controls.ageBands.value[0] ?? '';
  }

  private split(value: string): string[] | undefined {
    const items = value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    return items.length ? items : undefined;
  }

  private patchForm(value: DashboardFilter): void {
    this.form.patchValue(
      {
        preset: value.preset,
        startDate: value.startDate ?? '',
        endDate: value.endDate ?? '',
        categoryIds: value.categoryIds ?? [],
        ageBands: value.ageBands ?? [],
        neighborhoods: (value.neighborhoods ?? []).join(', '),
        postalCodes: (value.postalCodes ?? []).join(', '),
        disabilityTypes: value.disabilityTypes ?? [],
      },
      { emitEvent: false },
    );
  }
}
