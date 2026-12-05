import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'bee-native-header-sidebar-toggle',
  standalone: true,
  template: `
    <div class="tw:flex tw:min-h-16 tw:w-full tw:min-w-0 tw:items-center tw:justify-between tw:gap-4 tw:px-6 tw:py-2 max-[767px]:tw:min-h-15 max-[767px]:tw:gap-2 max-[767px]:tw:px-3">
      <button type="button" class="tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:border-0 tw:bg-transparent tw:p-0 tw:text-slate-600 hover:tw:text-slate-950 focus-visible:tw:rounded-sm focus-visible:tw:outline-2 focus-visible:tw:outline-offset-2 focus-visible:tw:outline-blue-600 tw:dark:text-slate-300 tw:dark:hover:text-white"
        aria-label="Toggle sidebar" aria-controls="bee-native-sidebar"
        [attr.aria-expanded]="expanded" (click)="toggleRequested.emit()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="tw:size-5" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16"/>
        </svg>
      </button>
      <ng-content select="bee-native-user-header"></ng-content>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BeeNativeHeaderSidebarToggleComponent {
  @Input() expanded = true;
  @Output() toggleRequested = new EventEmitter<void>();
}
