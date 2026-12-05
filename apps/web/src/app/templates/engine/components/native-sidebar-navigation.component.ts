import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { NgClass } from '@angular/common';
import { BeeIconComponent } from '../../../core/icons/bee-icon.component';
import type { BeeCoreNavigationItem, BeeCoreNavigationModel } from '../../../contracts/navigation.types';

/** Renders Core-provided navigation data; it does not decide access or resolve routes. */
@Component({
  selector: 'bee-native-sidebar-navigation',
  standalone: true,
  imports: [BeeIconComponent, NgClass],
  template: `
    <nav class="bee-native-sidebar-navigation" [ngClass]="classes" aria-label="Main navigation">
    @for (group of navigation.groups; track group.id) {
      <h4 class="tw:mb-2 tw:mt-5 tw:px-3 tw:text-[10px] tw:font-semibold tw:uppercase tw:tracking-[0.12em] tw:text-slate-500 first:tw:mt-0">{{ group.label }}</h4>
      @for (item of navigation.items; track item.id) {
        @if (item.group === group.id) {
          @if (!item.children.length) {
            <button type="button" class="dash-nav tw:flex tw:w-full tw:items-center tw:gap-3 tw:rounded-md tw:border-0 tw:bg-transparent tw:px-3 tw:py-2.5 tw:text-left tw:text-sm tw:text-slate-700 tw:transition-colors hover:tw:bg-slate-100 hover:tw:text-slate-950 focus-visible:tw:outline-2 focus-visible:tw:outline-blue-600 data-[active=true]:tw:bg-slate-100 data-[active=true]:tw:font-semibold" (click)="navigateRequested.emit(item.id)" [class.active]="activeSection === item.id" [attr.data-active]="activeSection === item.id ? 'true' : null" [attr.aria-current]="activeSection === item.id ? 'page' : null">
              <bee-icon [name]="item.icon" size="18px"></bee-icon><span>{{ item.label }}</span>
            </button>
          } @else {
            <button type="button" class="settings-nav tw:flex tw:w-full tw:items-center tw:justify-between tw:gap-3 tw:rounded-md tw:border-0 tw:bg-transparent tw:px-3 tw:py-2.5 tw:text-left tw:text-sm tw:text-slate-700 tw:transition-colors hover:tw:bg-slate-100 hover:tw:text-slate-950 focus-visible:tw:outline-2 focus-visible:tw:outline-blue-600 data-[active=true]:tw:bg-slate-100 data-[active=true]:tw:font-semibold" [class.active]="isActive(item)" [attr.data-active]="isActive(item) ? 'true' : null" [attr.aria-expanded]="expandedMenuId === item.id" [attr.aria-controls]="expandedMenuId === item.id ? 'sidebar-submenu-' + item.id : null" [attr.aria-current]="activeSection === item.id ? 'page' : null" (click)="toggleItem(item)">
              <span><bee-icon [name]="item.icon" size="18px"></bee-icon> {{ item.label }}</span>
              <span class="settings-nav__chevron tw:shrink-0 tw:text-slate-400"><bee-icon [name]="expandedMenuId === item.id ? 'chevronDown' : 'chevronRight'" size="14px"></bee-icon></span>
            </button>
            @if (expandedMenuId === item.id) {
              <div class="settings-nav__children tw:ml-4 tw:mt-1 tw:flex tw:flex-col tw:gap-0.5 tw:border-l tw:border-slate-200 tw:pl-2" [id]="'sidebar-submenu-' + item.id" role="group" [attr.aria-label]="item.label">
                @for (child of item.children; track child.id) {
                  <button type="button" class="tw:flex tw:min-h-9 tw:w-full tw:items-center tw:gap-2 tw:rounded-md tw:border-0 tw:bg-transparent tw:px-2 tw:py-1.5 tw:text-left tw:text-[13px] tw:text-slate-600 tw:transition-colors hover:tw:bg-slate-100 hover:tw:text-slate-950 focus-visible:tw:outline-2 focus-visible:tw:outline-blue-600 data-[active=true]:tw:bg-slate-100 data-[active=true]:tw:font-medium" [class.active]="activeSection === child.id" [attr.data-active]="activeSection === child.id ? 'true' : null" [attr.aria-current]="activeSection === child.id ? 'page' : null" (click)="navigateRequested.emit(child.id)" [attr.title]="child.description || null">
                    <span class="settings-nav__icon tw:grid tw:size-5 tw:shrink-0 tw:place-items-center tw:text-slate-400"><bee-icon [name]="child.icon || item.icon" size="16px"></bee-icon></span>
                    <span>{{ child.label }}</span>
                  </button>
                }
              </div>
            }
          }
        }
      }
    }
    </nav>
  `,
  styles: [`:host { display: block; min-width: 0; }`],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class BeeNativeSidebarNavigationComponent implements OnChanges {
  @Input() navigation: BeeCoreNavigationModel = { groups: [], items: [] };
  @Input() activeSection = '';
  @Input() classes = '';
  expandedMenuId = '';
  @Output() navigateRequested = new EventEmitter<string>();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['activeSection']) this.syncExpandedMenuToActiveSection();
    if (changes['navigation'] && this.expandedMenuId && !this.navigation.items.some(item => item.id === this.expandedMenuId)) {
      this.expandedMenuId = '';
    }
  }

  toggleItem(item: BeeCoreNavigationItem): void {
    if (this.expandedMenuId === item.id) {
      this.expandedMenuId = '';
      return;
    }

    this.expandedMenuId = item.id;
    const target = item.defaultChildId ?? item.children[0]?.id ?? item.id;
    if (target !== this.activeSection) this.navigateRequested.emit(target);
  }

  private syncExpandedMenuToActiveSection(): void {
    const activeParent = this.navigation.items.find(item =>
      item.id === this.activeSection || item.children.some(child => child.id === this.activeSection)
    );
    this.expandedMenuId = activeParent?.children.length ? activeParent.id : '';
  }

  isActive(item: BeeCoreNavigationItem): boolean {
    return this.activeSection === item.id || item.children.some(child => child.id === this.activeSection);
  }
}
