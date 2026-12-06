import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'bee-native-header-sidebar-toggle',
  standalone: true,
  host: {
    class: 'tw:block tw:w-full tw:min-w-0',
  },
  template: `
    <div class="bee-native-header-sidebar-toggle tw:box-border tw:flex tw:min-h-[60px] tw:w-full tw:min-w-0 tw:items-center tw:gap-0 md:tw:min-h-16">
      <div
        class="tw:box-border tw:flex tw:shrink-0 tw:items-center tw:justify-end tw:w-[60px] tw:basis-[60px] tw:justify-center tw:px-1 tw:transition-[width,flex-basis] tw:duration-[220ms] motion-reduce:tw:transition-none md:tw:justify-end md:tw:px-2"
        [class]="expanded
          ? 'tw:basis-[var(--bee-native-sidebar-expanded,248px)] tw:w-[var(--bee-native-sidebar-expanded,248px)]'
          : 'tw:basis-[var(--bee-native-sidebar-collapsed,68px)] tw:w-[var(--bee-native-sidebar-collapsed,68px)]'">
        <button
          type="button"
          class="tw:grid tw:size-10 tw:shrink-0 tw:place-items-center md:tw:translate-x-[50px] tw:border-0 tw:bg-transparent tw:p-0 tw:text-slate-600 hover:tw:text-slate-950 focus-visible:tw:rounded-sm focus-visible:tw:outline-2 focus-visible:tw:outline-offset-2 focus-visible:tw:outline-blue-600 tw:dark:text-slate-300 tw:dark:hover:text-white"
          aria-label="Toggle sidebar"
          aria-controls="bee-native-sidebar"
          [attr.aria-expanded]="expanded"
          (click)="toggleRequested.emit()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="tw:size-5" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16"/>
          </svg>
        </button>
      </div>
      <div class="tw:flex tw:min-w-0 tw:flex-1 tw:items-center tw:justify-end tw:px-3 md:tw:px-6">
        <ng-content select="bee-native-user-header"></ng-content>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BeeNativeHeaderSidebarToggleComponent {
  @Input() expanded = true;
  @Output() toggleRequested = new EventEmitter<void>();
}
