import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import type { BeeTemplateHeaderCompositionId } from '../header-config.types';

@Component({
  selector: 'bee-native-template-layout',
  standalone: true,
  template: `
    <main class="bee-native-layout tw:min-h-screen tw:w-full"
      [class.bee-native-layout--sidebar-enabled]="sidebarEnabled"
      [class.bee-native-layout--sidebar-collapsed]="sidebarCollapsed"
      [class.bee-native-layout--mobile-sidebar-open]="mobileSidebarOpen"
      [class.bee-native-layout--edge-header]="headerComposition === 'header-sidebar-edge-toggle'">
      <header class="bee-native-layout__topbar">
        @if (headerComposition === 'header-sidebar-edge-toggle') {
          <div class="bee-native-layout__brand-zone">
            <span class="bee-native-layout__brand-mark" role="img" aria-label="Bee Core">
              <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
                <path d="M20 3.5 31.7 10.25v13.5L20 30.5 8.3 23.75v-13.5L20 3.5Z" fill="currentColor" opacity=".12"/>
                <path d="M20 7.5 28.2 12.25v9.5L20 26.5l-8.2-4.75v-9.5L20 7.5Z" stroke="currentColor" stroke-width="2"/>
                <path d="m15.5 17 3 3 6-7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
            <button type="button" class="bee-native-layout__toggle bee-native-layout__toggle--edge"
              aria-label="Toggle sidebar" aria-controls="bee-native-sidebar"
              [attr.aria-expanded]="isSidebarExpanded" (click)="toggleSidebar()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m14.5 5-7 7 7 7"/>
              </svg>
            </button>
          </div>
        } @else {
          <button type="button" class="bee-native-layout__toggle"
            aria-label="Toggle sidebar" aria-controls="bee-native-sidebar"
            [attr.aria-expanded]="isSidebarExpanded" (click)="toggleSidebar()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          </button>
        }
        <ng-content select="bee-native-user-header"></ng-content>
      </header>
      <div class="bee-native-layout__body">
        <aside id="bee-native-sidebar" class="bee-native-layout__sidebar" aria-label="Main navigation">
          <!-- Navigation content will be added to the engine later. -->
        </aside>
        <section class="bee-native-layout__content">
          <ng-content></ng-content>
        </section>
      </div>
      @if (mobileSidebarOpen) {
        <button type="button" class="bee-native-layout__backdrop" aria-label="Close navigation" (click)="mobileSidebarOpen = false"></button>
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
  @Input() sidebarEnabled = true;
  @Input() headerComposition: BeeTemplateHeaderCompositionId = 'header-sidebar-toggle';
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
