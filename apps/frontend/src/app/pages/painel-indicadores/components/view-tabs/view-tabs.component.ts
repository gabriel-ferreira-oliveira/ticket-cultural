import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import type { DashboardView } from '../../dashboard-store.service';
import { VIEW_TABS } from '../../dashboard-labels';

@Component({
  selector: 'app-view-tabs',
  standalone: true,
  templateUrl: './view-tabs.component.html',
  styleUrl: './view-tabs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewTabsComponent {
  readonly active = input<DashboardView>('overview');
  readonly viewChange = output<DashboardView>();
  readonly tabs = VIEW_TABS;

  select(view: DashboardView): void {
    this.viewChange.emit(view);
  }

  onKeydown(event: KeyboardEvent, index: number): void {
    const last = this.tabs.length - 1;
    let next = index;
    if (event.key === 'ArrowRight') {
      next = index === last ? 0 : index + 1;
    } else if (event.key === 'ArrowLeft') {
      next = index === 0 ? last : index - 1;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = last;
    } else {
      return;
    }
    event.preventDefault();
    const tab = this.tabs[next];
    this.select(tab.id);
    const target = event.currentTarget as HTMLElement;
    const parent = target.parentElement;
    const nextButton = parent?.querySelectorAll<HTMLElement>('[role="tab"]')[
      next
    ];
    nextButton?.focus();
  }
}
