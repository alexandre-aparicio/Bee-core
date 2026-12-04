import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { BeeIconComponent } from '../../../../../core/icons/bee-icon.component';
import type { AppComponent } from '../../../../../app.component';

@Component({
  selector: 'nebula-sidebar',
  standalone: true,
  imports: [BeeIconComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './sidebar.component.css',
  template: `
    <aside class="nebula-sidebar" [class.nebula-sidebar--collapsed]="collapsed">
      <a class="nebula-sidebar-brand" href="/" aria-label="Bee Core">
        <span class="nebula-sidebar-brand-mark">✦</span><span class="nebula-sidebar-brand-name">bee-core</span>
      </a>
      <nav class="nebula-sidebar-nav" aria-label="Main navigation">
        @for (group of vm.visibleMenuGroups; track group) {
          <h2 class="nebula-sidebar-group">{{ vm.t('nav.group.' + group.toLowerCase()) }}</h2>
          @for (item of vm.navigationItems; track item.id) {
            @if (item.group === group) {
              @if (item.children.length > 0) {
                <button type="button" class="nebula-sidebar-item" [class.nebula-sidebar-item--active]="vm.isNavigationItemActive(item)" [attr.aria-label]="item.label" [attr.aria-expanded]="vm.expandedMenuId === item.id" (click)="vm.toggleNavigationMenu(item.id)">
                  <bee-icon [name]="item.icon" size="20px"></bee-icon><span class="nebula-sidebar-label">{{ item.label }}</span><bee-icon class="nebula-sidebar-chevron" [name]="vm.expandedMenuId === item.id ? 'chevronDown' : 'chevronRight'" size="14px"></bee-icon>
                </button>
                @if (vm.expandedMenuId === item.id && !collapsed) {
                  <div class="nebula-sidebar-children">
                    @for (child of item.children; track child.id) {
                      <button type="button" [class.nebula-sidebar-child--active]="vm.activeSection === child.id" (click)="vm.navigateSection(child.id)"><span>{{ child.label }}</span></button>
                    }
                  </div>
                }
              } @else {
                <button type="button" class="nebula-sidebar-item" [class.nebula-sidebar-item--active]="vm.activeSection === item.id" [attr.title]="collapsed ? item.label : null" (click)="vm.navigateSection(item.id)">
                  <bee-icon [name]="item.icon" size="20px"></bee-icon><span class="nebula-sidebar-label">{{ item.label }}</span>
                </button>
              }
            }
          }
        }
      </nav>
    </aside>
  `
})
export class BeeNebulaSidebarComponent {
  @Input({ required: true }) vm!: AppComponent;
  @Input() collapsed = false;
}
