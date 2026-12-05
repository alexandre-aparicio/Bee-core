import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { BeeIconComponent } from '../../../core/icons/bee-icon.component';

export interface BeeNativeSidebarNavigationChild {
  id: string;
  label: string;
  icon: string;
  description?: string;
}

export interface BeeNativeSidebarNavigationItem {
  id: string;
  label: string;
  icon: string;
  group: string;
  children: BeeNativeSidebarNavigationChild[];
}

export interface BeeNativeSidebarNavigationGroup {
  id: string;
  label: string;
}

/** Renders Core-provided navigation data; it does not decide access or resolve routes. */
@Component({
  selector: 'bee-native-sidebar-navigation',
  standalone: true,
  imports: [BeeIconComponent],
  template: `
    @for (group of groups; track group.id) {
      <h4>{{ group.label }}</h4>
      @for (item of items; track item.id) {
        @if (item.group === group.id) {
          @if (!item.children.length) {
            <button type="button" class="dash-nav" (click)="navigateRequested.emit(item.id)" [class.active]="activeSection === item.id">
              <bee-icon [name]="item.icon" size="18px"></bee-icon><span>{{ item.label }}</span>
            </button>
          } @else {
            <button type="button" class="settings-nav" [class.active]="isActive(item)" [attr.aria-expanded]="expandedMenuId === item.id" (click)="toggleRequested.emit(item.id)">
              <span><bee-icon [name]="item.icon" size="18px"></bee-icon> {{ item.label }}</span>
              <span class="settings-nav__chevron"><bee-icon [name]="expandedMenuId === item.id ? 'chevronDown' : 'chevronRight'" size="14px"></bee-icon></span>
            </button>
            @if (expandedMenuId === item.id) {
              <div class="settings-nav__children">
                @for (child of item.children; track child.id) {
                  <button type="button" [class.active]="activeSection === child.id" (click)="navigateRequested.emit(child.id)" [attr.title]="child.description || null">
                    <span class="settings-nav__icon"><bee-icon [name]="child.icon || item.icon" size="16px"></bee-icon></span>
                    <span>{{ child.label }}</span>
                  </button>
                }
              </div>
            }
          }
        }
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class BeeNativeSidebarNavigationComponent {
  @Input() groups: readonly BeeNativeSidebarNavigationGroup[] = [];
  @Input() items: readonly BeeNativeSidebarNavigationItem[] = [];
  @Input() activeSection = '';
  @Input() expandedMenuId = '';
  @Output() navigateRequested = new EventEmitter<string>();
  @Output() toggleRequested = new EventEmitter<string>();

  isActive(item: BeeNativeSidebarNavigationItem): boolean {
    return this.activeSection === item.id || item.children.some(child => child.id === this.activeSection);
  }
}
