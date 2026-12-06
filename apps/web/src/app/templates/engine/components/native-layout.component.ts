import { ChangeDetectionStrategy, Component, HostListener, Input, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { BeeTranslatePipe } from '../../../i18n/bee-translate.pipe';
import { BeeNativeSidebarStateService } from '../services/native-sidebar-state.service';

@Component({
  selector: 'bee-native-template-layout',
  standalone: true,
  imports: [BeeTranslatePipe],
  template: `
    <main class="tw:relative tw:min-h-dvh tw:w-full tw:overflow-x-clip tw:bg-[var(--bee-app-bg,var(--bee-surface))] tw:text-[var(--bee-text)]">
      <header class="tw:relative tw:z-40 tw:flex tw:min-h-[60px] tw:w-full tw:items-stretch tw:border-b tw:border-[var(--bee-border)] tw:md:min-h-16">
        <ng-content select="bee-native-header-sidebar-toggle, bee-native-header-sidebar-edge-toggle"></ng-content>
      </header>

      <div class="tw:relative tw:flex tw:min-h-[calc(100dvh-60px)] tw:min-w-0 tw:items-stretch tw:md:min-h-[calc(100dvh-64px)]">
        <aside
          id="bee-native-sidebar"
          [class]="sidebarClasses + (sidebarEnabled ? '' : ' tw:hidden')"
          [attr.aria-label]="'nav.mainNavigation' | beeT"
          [attr.aria-hidden]="!sidebarEnabled || (isMobileViewport && !mobileSidebarOpen) ? 'true' : null"
          [attr.inert]="!sidebarEnabled || (isMobileViewport && !mobileSidebarOpen) ? '' : null">
          <ng-content select="[beeNativeSidebar]"></ng-content>
        </aside>
        <section class="tw:relative tw:min-h-[calc(100dvh-60px)] tw:min-w-0 tw:flex-[1_1_auto] tw:md:min-h-0">
          <ng-content></ng-content>
        </section>
      </div>

      <button
        type="button"
        class="tw:fixed tw:inset-0 tw:z-50 tw:hidden tw:h-dvh tw:w-full tw:border-0 tw:bg-slate-950/35 tw:p-0 tw:opacity-0 tw:pointer-events-none tw:backdrop-blur-0 tw:transition-[opacity,backdrop-filter] tw:duration-[280ms] tw:ease-out tw:md:hidden tw:motion-reduce:transition-none"
        [class.tw:!block]="sidebarEnabled"
        [class.tw:!opacity-100]="mobileSidebarOpen && sidebarEnabled"
        [class.tw:!pointer-events-auto]="mobileSidebarOpen && sidebarEnabled"
        [class.tw:!backdrop-blur-[2px]]="mobileSidebarOpen && sidebarEnabled"
        [attr.aria-hidden]="!mobileSidebarOpen || !sidebarEnabled ? 'true' : null"
        [attr.aria-label]="'nav.closeNavigation' | beeT"
        [disabled]="!mobileSidebarOpen || !sidebarEnabled"
        (click)="closeMobileSidebar()">
      </button>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'tw:block tw:min-w-0', 'data-bee-native-layout': 'true' },
})
export class BeeNativeTemplateLayoutComponent implements OnDestroy {
  @Input() sidebarEnabled = true;
  sidebarCollapsed = false;
  mobileSidebarOpen = false;
  sidebarHoverExpanded = false;
  private readonly stateSubscription: Subscription;

  constructor(private readonly sidebarState: BeeNativeSidebarStateService) {
    this.stateSubscription = this.sidebarState.state$.subscribe(state => {
      this.sidebarCollapsed = state.collapsed;
      this.mobileSidebarOpen = state.mobileOpen;
      this.sidebarHoverExpanded = state.hoverExpanded;
    });
  }

  get isMobileViewport(): boolean {
    return typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
  }

  get sidebarClasses(): string {
    const expanded = !this.sidebarCollapsed || this.sidebarHoverExpanded;
    return [
      // Mobile-first: the sidebar is an off-canvas drawer by default.
      'tw:fixed tw:inset-y-0 tw:left-0 tw:z-[60] tw:min-h-dvh tw:w-[min(82vw,320px)] tw:max-w-[320px] tw:overflow-x-hidden tw:overflow-y-auto tw:border-r tw:border-[var(--bee-border)] tw:bg-[var(--bee-sidebar-bg,var(--bee-surface-raised,var(--bee-surface)))] tw:shadow-[12px_0_32px_rgb(15_23_42_/_14%)] tw:will-change-transform tw:transition-transform tw:duration-[280ms] tw:ease-[cubic-bezier(0.22,1,0.36,1)] tw:motion-reduce:transition-none',
      this.mobileSidebarOpen ? 'tw:translate-x-0' : 'tw:-translate-x-full',
      // Desktop restores the persistent/collapsible sidebar in document flow.
      'tw:md:relative tw:md:inset-auto tw:md:z-30 tw:md:min-h-[calc(100dvh-64px)] tw:md:max-h-none tw:md:w-auto tw:md:max-w-none tw:md:shrink-0 tw:md:overflow-visible tw:md:shadow-none tw:md:transition-[width,flex-basis] tw:md:duration-[220ms]',
      expanded
        ? 'tw:md:w-[var(--bee-native-sidebar-expanded,248px)] tw:md:basis-[var(--bee-native-sidebar-expanded,248px)]'
        : 'tw:md:w-[var(--bee-native-sidebar-collapsed,68px)] tw:md:basis-[var(--bee-native-sidebar-collapsed,68px)]',
      'tw:md:translate-x-0',
    ].join(' ');
  }

  get isSidebarExpanded(): boolean {
    return this.isMobileViewport ? this.mobileSidebarOpen : !this.sidebarCollapsed || this.sidebarHoverExpanded;
  }

  @HostListener('window:resize')
  onViewportResize(): void {
    if (!this.isMobileViewport) this.closeMobileSidebar();
  }

  toggleSidebar(): void { this.sidebarState.toggle(); }
  get isSidebarHoverExpanded(): boolean { return this.sidebarHoverExpanded; }
  closeMobileSidebar(): void { this.sidebarState.closeMobile(); }

  ngOnDestroy(): void { this.stateSubscription.unsubscribe(); }
}
