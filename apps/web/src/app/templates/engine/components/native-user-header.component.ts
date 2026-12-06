import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, Output } from '@angular/core';
import { BeeNativeHeaderElementOutletComponent } from './native-header-element-outlet.component';
import { BeeTemplateEngine } from '../../template-engine.service';
import type { BeeTemplateHeaderMenuItem, BeeTemplateHeaderSlotGroup } from '../header-config.types';
import type { BeeNativeHeaderContext, BeeNativeHeaderOutletCallbacks } from '../native-element.registry';

const BASE_USER_MENU_ITEMS: BeeTemplateHeaderMenuItem[] = [
  { id: 'profile', label: 'Profile', route: '/dashboard/profile', icon: 'circle-user' },
  { id: 'account-settings', label: 'Account Settings', route: '/dashboard/account-settings', icon: 'settings' },
  { id: 'activity-log', label: 'Activity Logs', route: '/dashboard/activity-log', icon: 'activity' }
];

@Component({
  selector: 'bee-native-user-header',
  standalone: true,
  imports: [BeeNativeHeaderElementOutletComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bee-native-user-header tw:flex tw:w-full tw:min-w-0 tw:items-center tw:justify-between tw:gap-3">
      <div class="tw:flex tw:min-w-0 tw:items-center tw:gap-3">
        @for (group of leftSlots; track group.id) {
          <div class="tw:relative tw:flex tw:min-w-0 tw:items-center">
            @for (item of group.elements; track item.element) {
              <bee-native-header-element-outlet [element]="item.element" [group]="item.group ?? group.id"
                [config]="item.config ?? {}" [context]="headerContext" [open]="isGroupOpen(item.group ?? group.id)" [callbacks]="outletCallbacks" />
            }
          </div>
        }
      </div>
      <div class="tw:flex tw:min-w-0 tw:items-center tw:justify-center tw:gap-3">
        @for (group of centerSlots; track group.id) {
          <div class="tw:relative tw:flex tw:min-w-0 tw:items-center">
            @for (item of group.elements; track item.element) {
              <bee-native-header-element-outlet [element]="item.element" [group]="item.group ?? group.id"
                [config]="item.config ?? {}" [context]="headerContext" [open]="isGroupOpen(item.group ?? group.id)" [callbacks]="outletCallbacks" />
            }
          </div>
        }
      </div>
      <div class="tw:flex tw:min-w-0 tw:items-center tw:justify-end tw:gap-3">
        @for (group of rightSlots; track group.id) {
          <div class="tw:relative tw:flex tw:min-w-0 tw:items-center">
            @for (item of group.elements; track item.element) {
              <bee-native-header-element-outlet [element]="item.element" [group]="item.group ?? group.id"
                [config]="item.config ?? {}" [context]="headerContext" [open]="isGroupOpen(item.group ?? group.id)" [callbacks]="outletCallbacks" />
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class BeeNativeUserHeaderComponent {
  @Input() initials = 'U';
  @Input() userName = 'User';
  @Input() userRole = 'Member';
  @Input() userEmail = '';
  @Input() avatarImageUrl = '';
  @Input() accessToken = '';
  @Input() tenantId = '';
  @Output() logoutRequested = new EventEmitter<void>();
  @Output() routeRequested = new EventEmitter<string>();

  private activeGroup = '';
  private unreadNotificationCount = 0;

  constructor(readonly templates: BeeTemplateEngine, private readonly changeDetector: ChangeDetectorRef) {}

  get leftSlots(): BeeTemplateHeaderSlotGroup[] { return this.templates.headerSlots().left ?? []; }
  get centerSlots(): BeeTemplateHeaderSlotGroup[] { return this.templates.headerSlots().center ?? []; }
  get rightSlots(): BeeTemplateHeaderSlotGroup[] { return this.templates.headerSlots().right ?? []; }

  get headerContext(): BeeNativeHeaderContext {
    return {
      initials: this.initials, name: this.userName, role: this.userRole, email: this.userEmail,
      imageUrl: this.avatarImageUrl, colorClass: this.avatarColorClass, accessToken: this.accessToken,
      tenantId: this.tenantId, menuItems: BASE_USER_MENU_ITEMS, unreadCount: this.unreadNotificationCount
    };
  }

  get outletCallbacks(): BeeNativeHeaderOutletCallbacks {
    return {
      toggleGroup: group => this.toggleGroup(group),
      closeGroup: group => this.closeGroup(group),
      routeRequested: route => this.routeRequested.emit(route),
      logout: () => this.requestLogout(),
      unreadCountChange: count => { this.unreadNotificationCount = count; this.changeDetector.markForCheck(); },
      notificationSelected: notification => this.selectNotification(notification)
    };
  }

  isGroupOpen(group: string): boolean { return !!group && this.activeGroup === group; }
  private toggleGroup(group: string): void {
    if (group) this.activeGroup = this.activeGroup === group ? '' : group;
    this.changeDetector.markForCheck();
  }
  private closeGroup(group: string): void {
    if (this.activeGroup === group) this.activeGroup = '';
    this.changeDetector.markForCheck();
  }
  private selectNotification(value: unknown): void {
    this.activeGroup = '';
    const notification = value as { action?: { route?: string } } | null;
    const route = notification?.action?.route;
    if (typeof route === 'string' && route.startsWith('/') && !route.startsWith('//')) this.routeRequested.emit(route);
    this.changeDetector.markForCheck();
  }
  private requestLogout(): void {
    this.activeGroup = '';
    this.logoutRequested.emit();
    this.changeDetector.markForCheck();
  }
  private get avatarColorClass(): string {
    const palette = ['bee-avatar-color-1', 'bee-avatar-color-2', 'bee-avatar-color-3', 'bee-avatar-color-4', 'bee-avatar-color-5', 'bee-avatar-color-6'];
    const seed = (this.initials || 'U').toUpperCase();
    const hash = [...seed].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 7);
    return palette[hash % palette.length];
  }
}
