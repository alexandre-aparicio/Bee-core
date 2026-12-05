import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { NgClass } from '@angular/common';
import { BeeIconComponent } from '../../../core/icons/bee-icon.component';
import type { BeeCoreNavigationItem, BeeCoreNavigationModel } from '../../../contracts/navigation.types';
import { BeeNativeSidebarStateService } from '../services/native-sidebar-state.service';

/**
 * Native, presentation-only navigation component.
 * Core owns the navigation snapshot, permissions and route resolution.
 * This component owns only expanded/collapsed presentation and menu interaction.
 */
@Component({
  selector: 'bee-native-sidebar-hover-navigation',
  standalone: true,
  imports: [BeeIconComponent, NgClass],
  template: `
    <nav class="bee-native-sidebar-navigation bee-native-sidebar-hover-navigation tw:flex tw:flex-col tw:gap-1" [ngClass]="classes" aria-label="Main navigation" (mouseenter)="onSidebarMouseEnter()" (mouseleave)="onSidebarMouseLeave()">
      @for (group of navigation.groups; track group.id) {
        <section class="tw:flex tw:flex-col tw:gap-1" [ngClass]="collapsed ? 'tw:mt-2' : 'tw:mt-4 first:tw:mt-0'">
          @if (!collapsed) {
            <h4 class="tw:mb-1 tw:px-3 tw:text-[10px] tw:font-semibold tw:uppercase tw:tracking-[0.12em] tw:text-slate-500">{{ group.label }}</h4>
          }
          @for (item of navigation.items; track item.id) {
            @if (item.group === group.id) {
              <div class="tw:relative tw:min-w-0">
                @if (!item.children.length) {
                  <button
                    type="button"
                    class="tw:flex tw:min-h-10 tw:w-full tw:items-center tw:rounded-md tw:border-0 tw:bg-transparent tw:py-2.5 tw:text-sm tw:text-slate-700 tw:transition-colors hover:tw:bg-slate-100 hover:tw:text-slate-950 focus-visible:tw:outline-2 focus-visible:tw:outline-blue-600 data-[active=true]:tw:bg-slate-100 data-[active=true]:tw:font-semibold"
                    [ngClass]="collapsed ? 'tw:justify-center tw:px-0' : 'tw:justify-start tw:gap-3 tw:px-3'"
                    [class.active]="activeSection === item.id"
                    [attr.data-active]="activeSection === item.id ? 'true' : null"
                    [attr.aria-label]="collapsed ? item.label : null"
                    [attr.title]="collapsed ? item.label : null"
                    [attr.aria-current]="activeSection === item.id ? 'page' : null"
                    (click)="navigateTo(item.id)">
                    <bee-icon [name]="item.icon" size="18px"></bee-icon>
                    @if (!collapsed) { <span class="tw:min-w-0 tw:truncate">{{ item.label }}</span> }
                  </button>
                } @else {
                  <button
                    type="button"
                    class="tw:flex tw:min-h-10 tw:w-full tw:items-center tw:rounded-md tw:border-0 tw:bg-transparent tw:py-2.5 tw:text-left tw:text-sm tw:text-slate-700 tw:transition-colors hover:tw:bg-slate-100 hover:tw:text-slate-950 focus-visible:tw:outline-2 focus-visible:tw:outline-blue-600 data-[active=true]:tw:bg-slate-100 data-[active=true]:tw:font-semibold"
                    [ngClass]="collapsed ? 'tw:justify-center tw:px-0' : 'tw:justify-between tw:gap-3 tw:px-3'"
                    [class.active]="isActive(item)"
                    [attr.data-active]="isActive(item) ? 'true' : null"
                    [attr.aria-label]="collapsed ? item.label : null"
                    [attr.title]="collapsed ? item.label : null"
                    [attr.aria-haspopup]="collapsed ? 'menu' : null"
                    [attr.aria-expanded]="collapsed ? floatingMenuId === item.id : expandedMenuId === item.id"
                    [attr.aria-controls]="collapsed
                      ? (floatingMenuId === item.id ? 'sidebar-floating-' + item.id : null)
                      : (expandedMenuId === item.id ? 'sidebar-submenu-' + item.id : null)"
                    [attr.aria-current]="activeSection === item.id ? 'page' : null"
                    (click)="toggleItem(item)">
                    <span class="tw:flex tw:min-w-0 tw:items-center" [ngClass]="collapsed ? '' : 'tw:gap-3'">
                      <bee-icon [name]="item.icon" size="18px"></bee-icon>
                      @if (!collapsed) { <span class="tw:min-w-0 tw:truncate">{{ item.label }}</span> }
                    </span>
                    @if (!collapsed) {
                      <span class="tw:shrink-0 tw:text-slate-400">
                        <bee-icon [name]="expandedMenuId === item.id ? 'chevronDown' : 'chevronRight'" size="14px"></bee-icon>
                      </span>
                    }
                  </button>

                  @if (!collapsed && expandedMenuId === item.id) {
                    <div
                      class="tw:ml-4 tw:mt-1 tw:flex tw:flex-col tw:gap-0.5 tw:border-l tw:border-slate-200 tw:pl-2"
                      [id]="'sidebar-submenu-' + item.id"
                      role="group"
                      [attr.aria-label]="item.label">
                      @for (child of item.children; track child.id) {
                        <button
                          type="button"
                          class="tw:flex tw:min-h-9 tw:w-full tw:items-center tw:gap-2 tw:rounded-md tw:border-0 tw:bg-transparent tw:px-2 tw:py-1.5 tw:text-left tw:text-[13px] tw:text-slate-600 tw:transition-colors hover:tw:bg-slate-100 hover:tw:text-slate-950 focus-visible:tw:outline-2 focus-visible:tw:outline-blue-600 data-[active=true]:tw:bg-slate-100 data-[active=true]:tw:font-medium"
                          [class.active]="activeSection === child.id"
                          [attr.data-active]="activeSection === child.id ? 'true' : null"
                          [attr.aria-current]="activeSection === child.id ? 'page' : null"
                          [attr.title]="child.description || null"
                          (click)="navigateTo(child.id)">
                          <span class="tw:grid tw:size-5 tw:shrink-0 tw:place-items-center tw:text-slate-400"><bee-icon [name]="child.icon || item.icon" size="16px"></bee-icon></span>
                          <span class="tw:min-w-0 tw:truncate">{{ child.label }}</span>
                        </button>
                      }
                    </div>
                  }

                  @if (collapsed && floatingMenuId === item.id) {
                    <div
                      class="tw:absolute tw:left-[calc(100%_+_0.5rem)] tw:top-0 tw:z-[80] tw:w-60 tw:max-w-[min(16rem,calc(100vw-5rem))] tw:rounded-lg tw:border tw:border-slate-200 tw:bg-white tw:p-2 tw:text-slate-800 tw:shadow-xl"
                      [id]="'sidebar-floating-' + item.id"
                      role="menu"
                      [attr.aria-label]="item.label">
                      <div class="tw:mb-1 tw:border-b tw:border-slate-100 tw:px-2 tw:pb-2 tw:pt-1 tw:text-xs tw:font-semibold tw:uppercase tw:tracking-wide tw:text-slate-500">
                        {{ item.label }}
                      </div>
                      @for (child of item.children; track child.id) {
                        <button
                          type="button"
                          role="menuitem"
                          class="tw:flex tw:min-h-10 tw:w-full tw:items-center tw:gap-2 tw:rounded-md tw:border-0 tw:bg-transparent tw:px-2.5 tw:py-2 tw:text-left tw:text-sm tw:text-slate-700 tw:transition-colors hover:tw:bg-slate-100 hover:tw:text-slate-950 focus-visible:tw:outline-2 focus-visible:tw:outline-blue-600 data-[active=true]:tw:bg-slate-100 data-[active=true]:tw:font-semibold"
                          [class.active]="activeSection === child.id"
                          [attr.data-active]="activeSection === child.id ? 'true' : null"
                          [attr.aria-current]="activeSection === child.id ? 'page' : null"
                          [attr.title]="child.description || null"
                          (click)="navigateTo(child.id)">
                          <bee-icon [name]="child.icon || item.icon" size="16px"></bee-icon>
                          <span class="tw:min-w-0 tw:truncate">{{ child.label }}</span>
                        </button>
                      }
                    </div>
                  }
                }
              </div>
            }
          }
        </section>
      }
    </nav>
  `,
  styles: [`:host { display: block; min-width: 0; }`],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class BeeNativeSidebarHoverNavigationComponent implements OnChanges {
  @Input() navigation: BeeCoreNavigationModel = { groups: [], items: [] };
  @Input() activeSection = '';
  @Input() classes = '';
  @Input() collapsed = false;
  expandedMenuId = '';
  floatingMenuId = '';
  @Output() navigateRequested = new EventEmitter<string>();

  constructor(private readonly elementRef: ElementRef<HTMLElement>, private readonly sidebarState: BeeNativeSidebarStateService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['collapsed']) {
      this.floatingMenuId = '';
      if (this.collapsed) this.expandedMenuId = '';
      else this.syncExpandedMenuToActiveSection();
    }
    if (changes['activeSection'] && !this.collapsed) this.syncExpandedMenuToActiveSection();
    if (changes['navigation']) {
      const hasItem = (id: string): boolean => this.navigation.items.some(item => item.id === id);
      if (this.expandedMenuId && !hasItem(this.expandedMenuId)) this.expandedMenuId = '';
      if (this.floatingMenuId && !hasItem(this.floatingMenuId)) this.floatingMenuId = '';
    }
  }

  onSidebarMouseEnter(): void {
    if (this.collapsed && typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches) this.sidebarState.setHoverExpanded(true);
  }

  onSidebarMouseLeave(): void {
    this.sidebarState.setHoverExpanded(false);
  }

  toggleItem(item: BeeCoreNavigationItem): void {
    if (this.collapsed) {
      this.expandedMenuId = '';
      if (this.floatingMenuId === item.id) {
        this.floatingMenuId = '';
        return;
      }
      this.floatingMenuId = item.id;
    } else {
      this.floatingMenuId = '';
      this.expandedMenuId = this.expandedMenuId === item.id ? '' : item.id;
      if (!this.expandedMenuId) return;
    }

    const target = item.defaultChildId ?? item.children[0]?.id ?? item.id;
    if (target !== this.activeSection) this.navigateRequested.emit(target);
  }

  navigateTo(sectionId: string): void {
    this.expandedMenuId = '';
    this.floatingMenuId = '';
    this.navigateRequested.emit(sectionId);
  }

  @HostListener('document:click', ['$event'])
  closeFloatingMenuOnOutsideClick(event: MouseEvent): void {
    if (this.floatingMenuId && !this.elementRef.nativeElement.contains(event.target as Node)) {
      this.floatingMenuId = '';
    }
  }

  @HostListener('document:keydown.escape')
  closeMenusOnEscape(): void {
    this.floatingMenuId = '';
    this.expandedMenuId = '';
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
