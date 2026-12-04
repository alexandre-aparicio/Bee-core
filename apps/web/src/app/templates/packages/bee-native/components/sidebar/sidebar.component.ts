import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { BeeIconComponent } from '../../../../core/icons/bee-icon.component';
import type { AppComponent } from '../../../../app.component';

@Component({
  selector: 'bee-native-sidebar',
  standalone: true,
  imports: [BeeIconComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './sidebar.component.css',
  template: `
    <aside class="native-sidebar" [class.native-sidebar--collapsed]="collapsed">
      <a class="native-sidebar-brand" href="/" aria-label="Bee Core">
        <span class="native-sidebar-brand-mark">✦</span><span class="native-sidebar-brand-name">bee-core</span>
      </a>
      <nav class="native-sidebar-nav" aria-label="Main navigation">
        @for (group of vm.visibleMenuGroups; track group) {
          <h2 class="native-sidebar-group">{{ vm.t('nav.group.' + group.toLowerCase()) }}</h2>
          @for (item of vm.navigationItems; track item.id) {
            @if (item.group === group) {
              @if (item.children.length > 0) {
                <button type="button" class="native-sidebar-item" [class.native-sidebar-item--active]="vm.isNavigationItemActive(item)" [attr.title]="collapsed ? item.label : null" [attr.aria-expanded]="vm.expandedMenuId === item.id" (click)="vm.toggleNavigationMenu(item.id)">
                  <bee-icon [name]="item.icon" size="20px"></bee-icon><span class="native-sidebar-label">{{ item.label }}</span><bee-icon class="native-sidebar-chevron" [name]="vm.expandedMenuId === item.id ? 'chevronDown' : 'chevronRight'" size="14px"></bee-icon>
                </button>
                @if (vm.expandedMenuId === item.id && !collapsed) {
                  <div class="native-sidebar-children">
                    @for (child of item.children; track child.id) {
                      <button type="button" [class.native-sidebar-child--active]="vm.activeSection === child.id" (click)="vm.navigateSection(child.id)"><span>{{ child.label }}</span></button>
                    }
                  </div>
                }
              } @else {
                <button type="button" class="native-sidebar-item" [class.native-sidebar-item--active]="vm.activeSection === item.id" [attr.title]="collapsed ? item.label : null" (click)="vm.navigateSection(item.id)">
                  <bee-icon [name]="item.icon" size="20px"></bee-icon><span class="native-sidebar-label">{{ item.label }}</span>
                </button>
              }
            }
          }
        }
      </nav>
    </aside>
  `
})
export class BeeNativeSidebarComponent {
  @Input({ required: true }) vm!: AppComponent;
  @Input() collapsed = false;
}
