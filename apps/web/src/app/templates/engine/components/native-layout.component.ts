import { ChangeDetectionStrategy, Component, Input, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { BeeNativeSidebarStateService } from '../services/native-sidebar-state.service';

@Component({
  selector: 'bee-native-template-layout',
  standalone: true,
  template: `
    <main class="bee-native-layout tw:min-h-screen tw:w-full"
      [class.bee-native-layout--sidebar-enabled]="sidebarEnabled"
      [class.bee-native-layout--sidebar-collapsed]="sidebarCollapsed"
      [class.bee-native-layout--sidebar-hover-expanded]="sidebarHoverExpanded"
      [class.bee-native-layout--mobile-sidebar-open]="mobileSidebarOpen">
      <header class="bee-native-layout__topbar">
        <ng-content select="bee-native-header-sidebar-toggle, bee-native-header-sidebar-edge-toggle"></ng-content>
      </header>
      <div class="bee-native-layout__body">
        <aside id="bee-native-sidebar" class="bee-native-layout__sidebar" aria-label="Main navigation">
          <ng-content select="[beeNativeSidebar]"></ng-content>
        </aside>
        <section class="bee-native-layout__content">
          <ng-content></ng-content>
        </section>
      </div>
      @if (mobileSidebarOpen) {
        <button type="button" class="bee-native-layout__backdrop" aria-label="Close navigation" (click)="closeMobileSidebar()"></button>
      }
    </main>
  `,
  styleUrls: ['./native-layout.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'bee-native-template-host', 'data-bee-native-layout': 'true' },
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

  get isSidebarExpanded(): boolean {
    return typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
      ? this.mobileSidebarOpen
      : !this.sidebarCollapsed;
  }

  toggleSidebar(): void { this.sidebarState.toggle(); }
  get isSidebarHoverExpanded(): boolean { return this.sidebarHoverExpanded; }
  closeMobileSidebar(): void { this.sidebarState.closeMobile(); }

  ngOnDestroy(): void { this.stateSubscription.unsubscribe(); }
}
