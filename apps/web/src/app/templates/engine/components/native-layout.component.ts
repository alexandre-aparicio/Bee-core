import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'bee-native-template-layout',
  standalone: true,
  template: `
    <main class="bee-native-layout tw:min-h-screen tw:w-full"
      [class.bee-native-layout--sidebar-enabled]="sidebarEnabled"
      [class.bee-native-layout--sidebar-collapsed]="sidebarCollapsed"
      [class.bee-native-layout--mobile-sidebar-open]="mobileSidebarOpen">
      @if (sidebarEnabled) {
        <header class="bee-native-layout__topbar">
          <button type="button" class="bee-native-layout__toggle"
            aria-label="Toggle sidebar"
            aria-controls="bee-native-sidebar"
            [attr.aria-expanded]="isSidebarExpanded"
            (click)="toggleSidebar()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          </button>
          <ng-content select="bee-native-user-header"></ng-content>
        </header>
        <div class="bee-native-layout__body">
          <aside id="bee-native-sidebar" class="bee-native-layout__sidebar" aria-label="Main navigation">
            <!-- Intentionally empty: navigation items will be added to the engine later. -->
          </aside>
          <section class="bee-native-layout__content">
            <ng-content></ng-content>
          </section>
        </div>
        @if (mobileSidebarOpen) {
          <button type="button" class="bee-native-layout__backdrop" aria-label="Close navigation" (click)="mobileSidebarOpen = false"></button>
        }
      } @else {
        <ng-content></ng-content>
      }
    </main>
  `,
  styleUrls: ['./native-layout.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    class: 'bee-native-template-host',
    'data-bee-native-layout': 'true'
  },
})
export class BeeNativeTemplateLayoutComponent {
  @Input() sidebarEnabled = false;
  sidebarCollapsed = false;
  mobileSidebarOpen = false;

  get isSidebarExpanded(): boolean {
    return typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
      ? this.mobileSidebarOpen
      : !this.sidebarCollapsed;
  }

  toggleSidebar(): void {
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
      this.mobileSidebarOpen = !this.mobileSidebarOpen;
      return;
    }
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }
}
