import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { BeeNativeSidebarStateService } from '../services/native-sidebar-state.service';

@Component({
  selector: 'bee-native-header-sidebar-edge-toggle',
  standalone: true,
  template: `
    <div class="tw:flex tw:min-h-16 tw:w-full tw:min-w-0 tw:items-center tw:justify-between tw:gap-4 tw:px-6 tw:py-2 max-[767px]:tw:min-h-15 max-[767px]:tw:gap-2 max-[767px]:tw:px-3">
      <div class="tw:relative tw:flex tw:h-16 tw:shrink-0 tw:items-center tw:justify-between tw:border-r tw:border-slate-200 tw:transition-[width] tw:duration-200 tw:ease-in-out tw:dark:border-slate-700 max-[767px]:tw:h-15 max-[767px]:tw:border-r-0 max-[767px]:tw:pr-2" [style.width.px]="expanded ? 248 : 68">
        @if (expanded) {
          <span class="tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:text-slate-600 tw:dark:text-slate-300" role="img" aria-label="Bee Core">
            <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" class="tw:size-9"><path d="M20 3.5 31.7 10.25v13.5L20 30.5 8.3 23.75v-13.5L20 3.5Z" fill="currentColor" opacity=".12"/><path d="M20 7.5 28.2 12.25v9.5L20 26.5l-8.2-4.75v-9.5L20 7.5Z" stroke="currentColor" stroke-width="2"/><path d="m15.5 17 3 3 6-7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
        }
        <button type="button" class="tw:absolute tw:right-0 tw:top-1/2 tw:z-10 tw:grid tw:size-8 tw:translate-x-1/2 tw:-translate-y-1/2 tw:place-items-center tw:border-0 tw:bg-transparent tw:p-0 tw:text-slate-600 tw:transition-colors hover:tw:text-slate-950 focus-visible:tw:rounded-sm focus-visible:tw:outline-2 focus-visible:tw:outline-offset-2 focus-visible:tw:outline-blue-600 tw:dark:text-slate-300 tw:dark:hover:text-white" aria-label="Toggle sidebar" aria-controls="bee-native-sidebar" [attr.aria-expanded]="expanded" (click)="toggleSidebar()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-5 tw:transition-transform tw:duration-200" [style.transform]="expanded ? null : 'rotate(180deg)'" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg>
        </button>
      </div>
      <ng-content select="bee-native-user-header"></ng-content>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BeeNativeHeaderSidebarEdgeToggleComponent implements OnDestroy {
  private readonly subscription: Subscription;
  constructor(private readonly sidebarState: BeeNativeSidebarStateService, private readonly cdr: ChangeDetectorRef) {
    this.subscription = this.sidebarState.state$.subscribe(() => this.cdr.markForCheck());
  }
  get expanded(): boolean {
    const state = this.sidebarState.snapshot;
    return typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches ? state.mobileOpen : !state.collapsed;
  }
  toggleSidebar(): void { this.sidebarState.toggle(); }
  ngOnDestroy(): void { this.subscription.unsubscribe(); }
}
