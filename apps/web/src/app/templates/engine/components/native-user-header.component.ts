import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { BeeNativeHeaderFullscreenToggleComponent } from './native-header-fullscreen-toggle.component';
import { BeeNativeThemeModeToggleComponent } from './native-theme-mode-toggle.component';
import { BeeNativeNotificationBellComponent } from './native-notification-bell.component';
import { BeeNativeNotificationDropdownComponent, type BeeNativeNotification } from './native-notification-dropdown.component';
import { BeeNativeUserAvatarComponent } from './native-user-avatar.component';
import { BeeNativeUserAvatarIdentityComponent } from './native-user-avatar-identity.component';
import { BeeNativeUserDropdownComponent } from './native-user-dropdown.component';
import { BeeNativeUserDropdownSlideComponent } from './native-user-dropdown-slide.component';
import { BeeNativeUserDropdownPanelComponent } from './native-user-dropdown-panel.component';
import { BeeTemplateEngine } from '../../template-engine.service';
import type { BeeTemplateHeaderMenuItem } from '../header-config.types';

const BASE_USER_MENU_ITEMS: BeeTemplateHeaderMenuItem[] = [
  { id: 'profile', label: 'Profile', route: '/dashboard/profile', icon: 'circle-user' },
  { id: 'account-settings', label: 'Account Settings', route: '/dashboard/account-settings', icon: 'settings' },
  { id: 'activity-log', label: 'Activity Logs', route: '/dashboard/activity-log', icon: 'activity' }
];

@Component({
  selector: 'bee-native-user-header',
  standalone: true,
  imports: [BeeNativeHeaderFullscreenToggleComponent, BeeNativeThemeModeToggleComponent, BeeNativeNotificationBellComponent, BeeNativeNotificationDropdownComponent, BeeNativeUserAvatarComponent,
    BeeNativeUserAvatarIdentityComponent, BeeNativeUserDropdownComponent,
    BeeNativeUserDropdownSlideComponent, BeeNativeUserDropdownPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bee-native-user-header tw:flex tw:w-full tw:items-center tw:justify-end tw:gap-3">
      @if (themeModeConfig) {
        <bee-native-theme-mode-toggle />
      }
      @if (notificationsEnabled) {
        <div class="tw:relative tw:flex tw:items-center">
          <bee-native-notification-bell [unreadCount]="unreadNotificationCount" [open]="notificationsOpen" (toggleRequested)="toggleNotifications()" />
          <bee-native-notification-dropdown [open]="notificationsOpen" [accessToken]="accessToken" [tenantId]="tenantId"
            (closed)="notificationsOpen = false" (unreadCountChange)="unreadNotificationCount = $event"
            (notificationSelected)="selectNotification($event)" />
        </div>
      }
      @if (fullscreenConfig) {
        <bee-native-header-fullscreen-toggle [classes]="fullscreenConfig.classes ?? ''" />
      }
      <div class="tw:relative tw:flex tw:min-w-0 tw:items-center tw:justify-start">
        @if (avatarConfig) {
          <bee-native-user-avatar [initials]="initials" [name]="userName" [imageUrl]="avatarImageUrl"
            [classes]="avatarConfig.classes ?? ''" [colorClass]="avatarColorClass" [expanded]="menuOpen"
            (activate)="toggleMenu()" />
        }
        @if (identityAvatarConfig) {
          <bee-native-user-avatar-identity [initials]="initials" [name]="userName" [role]="userRole"
            [imageUrl]="avatarImageUrl" [classes]="identityAvatarConfig.classes ?? ''"
            [colorClass]="avatarColorClass" [expanded]="menuOpen" (activate)="toggleMenu()" />
        }
        @if (panelDropdownConfig) {
          <bee-native-user-dropdown-panel [open]="menuOpen" (closed)="menuOpen = false"
            (routeRequested)="routeRequested.emit($event)" (logout)="requestLogout()" />
        }
        @if (slideDropdownConfig) {
          <bee-native-user-dropdown-slide [open]="menuOpen" [classes]="slideDropdownConfig.classes ?? ''" [showIdentity]="slideDropdownConfig.showIdentity ?? false"
            [profileIcon]="slideDropdownConfig.profileIcon" [menuIcons]="slideDropdownConfig.menuIcons ?? {}" [logoutIcon]="slideDropdownConfig.logoutIcon ?? 'log-out'"
            [initials]="initials" [name]="userName" [email]="userEmail" [items]="menuItems"
            (closed)="menuOpen = false" (routeRequested)="routeRequested.emit($event)" (logout)="requestLogout()" />
        }
        @if (standardDropdownConfig) {
          <bee-native-user-dropdown [open]="menuOpen" [classes]="standardDropdownConfig.classes ?? ''"
            [items]="menuItems" (closed)="menuOpen = false"
            (routeRequested)="routeRequested.emit($event)" (logout)="requestLogout()" />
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
  @Output() notificationSelected = new EventEmitter<BeeNativeNotification>();
  menuOpen = false;
  notificationsOpen = false;
  unreadNotificationCount = 0;

  constructor(readonly templates: BeeTemplateEngine) {}

  get avatarColorClass(): string {
    const palette = ['bee-avatar-color-1', 'bee-avatar-color-2', 'bee-avatar-color-3', 'bee-avatar-color-4', 'bee-avatar-color-5', 'bee-avatar-color-6'];
    const seed = (this.initials || 'U').toUpperCase();
    const hash = [...seed].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 7);
    return palette[hash % palette.length];
  }

  get themeModeConfig() { return this.templates.headerElementConfig('theme-mode-toggle'); }
  get notificationBellConfig() { return this.templates.headerElementConfig('notification-bell'); }
  get notificationDropdownConfig() { return this.templates.headerElementConfig('notification-dropdown'); }\n  get notificationsEnabled(): boolean {\n    return this.templates.getActive('dashboard').id === 'aura'\n      && !!this.notificationBellConfig\n      && !!this.notificationDropdownConfig;\n  }
  get fullscreenConfig() { return this.templates.headerElementConfig('header-fullscreen-toggle'); }
  get avatarConfig() { return this.templates.headerElementConfig('user-avatar'); }
  get identityAvatarConfig() { return this.templates.headerElementConfig('user-avatar-identity'); }
  get panelDropdownConfig() { return this.templates.headerElementConfig('user-dropdown-panel'); }
  get slideDropdownConfig() { return this.templates.headerElementConfig('user-dropdown-slide'); }
  get standardDropdownConfig() { return this.templates.headerElementConfig('user-dropdown'); }
  get menuItems(): BeeTemplateHeaderMenuItem[] { return BASE_USER_MENU_ITEMS; }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
    if (this.menuOpen) this.notificationsOpen = false;
  }
  toggleNotifications(): void {
    this.notificationsOpen = !this.notificationsOpen;
    if (this.notificationsOpen) this.menuOpen = false;
  }
  selectNotification(notification: BeeNativeNotification): void {
    this.notificationsOpen = false;
    this.notificationSelected.emit(notification);
    if (notification.action?.route?.startsWith('/') && !notification.action.route.startsWith('//')) this.routeRequested.emit(notification.action.route);
  }
  requestLogout(): void { this.menuOpen = false; this.notificationsOpen = false; this.logoutRequested.emit(); }
}