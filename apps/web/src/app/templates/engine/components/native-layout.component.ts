import { ChangeDetectionStrategy, Component, Input, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { BeeTranslatePipe } from '../../../i18n/bee-translate.pipe';
import { BeeNativeSidebarStateService } from '../services/native-sidebar-state.service';

@Component({
  selector: 'bee-native-template-layout',
  standalone: true,
  imports: [BeeTranslatePipe],
  template: `
    <main class="tw:relative tw:min-h-screen tw:w-full tw:overflow-x-clip tw:bg-[var(--bee-app-bg,var(--bee-surface))] tw:text-[var(--bee-text)]">
      <header class="tw:relative tw:z-40 tw:flex tw:min-h-16 tw:w-full tw:items-stretch tw:border-b tw:border-[var(--bee-border)] max-[767px]:tw:min-h-15">
        <ng-content select="bee-native-header-sidebar-toggle, bee-native-header-sidebar-edge-toggle"></ng-content>
      </header>

      <div class="tw:flex tw:min-h-[calc(100vh-64px)] tw:min-w-0 tw:items-stretch max-[767px]:tw:block max-[767px]:tw:min-h-[calc(100vh-60px)]">
        <aside
          id="bee-native-sidebar"
          [class]="sidebarClasses"
          [class.tw:hidden]="!sidebarEnabled"
          [attr.aria-label]="'nav.mainNavigation' | beeT">
          <ng-content select="[beeNativeSidebar]"></ng-content>
        </aside>
        <section class="tw:relative tw:min-w-0 tw:flex-[1_1_auto]">
          <ng-content></ng-content>
        </section>
      </div>

      @if (mobileSidebarOpen && sidebarEnabled) {
        <button
          type="button"
          class="tw:fixed tw:inset-0 tw:z-50 tw:h-full tw:w-full tw:border-0 tw:bg-black/40 tw:p-0 max-[767px]:tw:block"
          [attr.aria-label]="'nav.closeNavigation' | beeT"
          (click)="closeMobileSidebar()">
        </button>
      }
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

  get sidebarClasses(): string {
    const expanded = !this.sidebarCollapsed || this.sidebarHoverExpanded;
    return [
      'tw:relative tw:z-30 tw:min-h-[calc(100vh-64px)] tw:flex-none tw:overflow-visible tw:border-r tw:border-[var(--bee-border)] tw:bg-[var(--bee-sidebar-bg,var(--bee-surface-raised,var(--bee-surface)))] tw:transition-[width,flex-basis,transform] tw:duration-[220ms] tw:ease-in-out motion-reduce:tw:transition-none',
      expanded
        ? 'tw:w-[var(--bee-native-sidebar-expanded,248px)] tw:basis-[var(--bee-native-sidebar-expanded,248px)]'
        : 'tw:w-[var(--bee-native-sidebar-collapsed,68px)] tw:basis-[var(--bee-native-sidebar-collapsed,68px)]',
      'max-[767px]:tw:fixed max-[767px]:tw:inset-y-0 max-[767px]:tw:left-0 max-[767px]:tw:z-[60] max-[767px]:tw:min-h-dvh max-[767px]:tw:w-[min(82vw,320px)] max-[767px]:tw:basis-auto max-[767px]:tw:shadow-[12px_0_32px_rgb(15_23_42_/_14%)]',
      this.mobileSidebarOpen ? 'max-[767px]:tw:translate-x-0' : 'max-[767px]:tw:-translate-x-full',
    ].join(' ');
  }

  get isSidebarExpanded(): boolean {
    return typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
      ? this.mobileSidebarOpen
      : !this.sidebarCollapsed || this.sidebarHoverExpanded;
  }

  toggleSidebar(): void { this.sidebarState.toggle(); }
  get isSidebarHoverExpanded(): boolean { return this.sidebarHoverExpanded; }
  closeMobileSidebar(): void { this.sidebarState.closeMobile(); }

  ngOnDestroy(): void { this.stateSubscription.unsubscribe(); }
}
