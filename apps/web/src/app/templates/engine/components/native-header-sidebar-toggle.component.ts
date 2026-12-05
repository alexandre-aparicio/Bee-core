import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { BeeNativeSidebarStateService } from '../services/native-sidebar-state.service';

@Component({
  selector: 'bee-native-header-sidebar-toggle',
  standalone: true,
  template: `
    <div class="bee-native-header-sidebar-toggle tw:flex tw:min-h-16 tw:w-full tw:min-w-0 tw:items-center tw:gap-0 max-[767px]:tw:min-h-15">
      <div class="bee-native-header-sidebar-toggle__sidebar-zone">
        <button type="button" class="tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:border-0 tw:bg-transparent tw:p-0 tw:text-slate-600 hover:tw:text-slate-950 focus-visible:tw:rounded-sm focus-visible:tw:outline-2 focus-visible:tw:outline-offset-2 focus-visible:tw:outline-blue-600 tw:dark:text-slate-300 tw:dark:hover:text-white"
          aria-label="Toggle sidebar" aria-controls="bee-native-sidebar"
          [attr.aria-expanded]="expanded" (click)="toggleSidebar()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="tw:size-5" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>
      </div>
      <div class="bee-native-header-sidebar-toggle__user"><ng-content select="bee-native-user-header"></ng-content></div>
    </div>
  `,
  styles: [`
    :host { display: block; width: 100%; min-width: 0; }
    .bee-native-header-sidebar-toggle { box-sizing: border-box; }
    .bee-native-header-sidebar-toggle__sidebar-zone {
      box-sizing: border-box; display: flex;
      flex: 0 0 var(--bee-native-sidebar-expanded, 248px);
      width: var(--bee-native-sidebar-expanded, 248px);
      min-width: 0; align-items: center; justify-content: flex-end;
      padding-inline: 8px; transition: width 220ms ease, flex-basis 220ms ease;
    }
    .bee-native-header-sidebar-toggle__sidebar-zone button { transform: translateX(50px); }
    .bee-native-header-sidebar-toggle__user { display: flex; flex: 1 1 auto; min-width: 0; align-items: center; justify-content: flex-end; padding-inline: 24px; }
    :host-context(.bee-native-layout--sidebar-collapsed) .bee-native-header-sidebar-toggle__sidebar-zone { flex-basis: var(--bee-native-sidebar-collapsed, 68px); width: var(--bee-native-sidebar-collapsed, 68px); }
    @media (max-width: 767px) {
      .bee-native-header-sidebar-toggle__sidebar-zone { flex-basis: 60px; width: 60px; padding-inline: 8px; }
      .bee-native-header-sidebar-toggle__sidebar-zone button { transform: translateX(0); }
      .bee-native-header-sidebar-toggle__user { padding-inline: 12px; }
    }
    @media (prefers-reduced-motion: reduce) { .bee-native-header-sidebar-toggle__sidebar-zone { transition: none; } }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BeeNativeHeaderSidebarToggleComponent implements OnDestroy {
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
