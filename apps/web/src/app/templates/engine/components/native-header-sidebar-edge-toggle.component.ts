import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'bee-native-header-sidebar-edge-toggle',
  standalone: true,
  template: `
    <div class="tw:flex tw:min-h-[60px] tw:w-full tw:min-w-0 tw:items-center tw:justify-between tw:gap-2 tw:px-3 tw:py-1.5 md:tw:min-h-16 md:tw:gap-4 md:tw:px-6 md:tw:py-2">
      <div
        class="tw:relative tw:flex tw:h-[60px] tw:w-[60px] tw:basis-[60px] tw:shrink-0 tw:items-center tw:justify-center tw:border-r-0 tw:pr-1 tw:transition-[width,flex-basis] tw:duration-200 tw:ease-in-out motion-reduce:tw:transition-none tw:dark:border-slate-700 md:tw:h-16 md:tw:w-auto md:tw:justify-between md:tw:border-r md:tw:pr-0"
        [class]="expanded
          ? 'tw:basis-[var(--bee-native-sidebar-expanded,248px)] tw:w-[var(--bee-native-sidebar-expanded,248px)]'
          : 'tw:basis-[var(--bee-native-sidebar-collapsed,68px)] tw:w-[var(--bee-native-sidebar-collapsed,68px)]'">
        @if (expanded) {
          <span class="tw:hidden tw:size-10 tw:shrink-0 tw:place-items-center md:tw:grid tw:overflow-hidden tw:text-slate-600 tw:dark:text-slate-300">
            @if (tenantLogoUrl) {
              <img
                [src]="tenantLogoUrl"
                [alt]="tenantName + ' logo'"
                class="tw:size-8 tw:object-contain md:tw:size-9" />
            } @else {
              <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" class="tw:size-8 md:tw:size-9">
                <rect x="5.5" y="5.5" width="29" height="29" rx="8" stroke="currentColor" stroke-width="1.8" opacity=".35"/>
                <path d="M12 27V18.5L20 12l8 6.5V27H12Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
                <path d="M17 27v-6h6v6M10 29.5h20" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
              </svg>
            }
          </span>
        }
        <button
          type="button"
          class="tw:absolute tw:right-1/2 tw:top-1/2 tw:z-10 tw:grid tw:size-8 tw:translate-x-1/2 md:tw:right-0 tw:-translate-y-1/2 tw:place-items-center tw:border-0 tw:bg-transparent tw:p-0 tw:text-slate-600 tw:transition-colors hover:tw:text-slate-950 focus-visible:tw:rounded-sm focus-visible:tw:outline-2 focus-visible:tw:outline-offset-2 focus-visible:tw:outline-blue-600 tw:dark:text-slate-300 tw:dark:hover:text-white"
          aria-label="Toggle sidebar"
          aria-controls="bee-native-sidebar"
          [attr.aria-expanded]="expanded"
          (click)="toggleRequested.emit()">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            [class]="expanded
              ? 'tw:size-5 tw:transition-transform tw:duration-200 motion-reduce:tw:transition-none'
              : 'tw:size-5 tw:rotate-180 tw:transition-transform tw:duration-200 motion-reduce:tw:transition-none'"
            aria-hidden="true">
            <path d="m14.5 5-7 7 7 7"/>
          </svg>
        </button>
      </div>
      <ng-content select="bee-native-user-header"></ng-content>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BeeNativeHeaderSidebarEdgeToggleComponent {
  @Input() expanded = true;
  /** Tenant branding takes precedence; a neutral tenant mark is shown until one is supplied. */
  @Input() tenantLogoUrl = '';
  @Input() tenantName = 'Tenant';
  @Output() toggleRequested = new EventEmitter<void>();
}
