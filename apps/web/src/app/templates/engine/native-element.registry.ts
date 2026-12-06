import type { Type } from '@angular/core';
import { BeeNativeUserAvatarComponent } from './components/native-user-avatar.component';
import { BeeNativeUserAvatarIdentityComponent } from './components/native-user-avatar-identity.component';
import { BeeNativeUserDropdownComponent } from './components/native-user-dropdown.component';
import { BeeNativeUserDropdownSlideComponent } from './components/native-user-dropdown-slide.component';
import { BeeNativeUserDropdownPanelComponent } from './components/native-user-dropdown-panel.component';
import { BeeNativeNotificationBellComponent } from './components/native-notification-bell.component';
import { BeeNativeNotificationDropdownComponent } from './components/native-notification-dropdown.component';
import { BeeNativeHeaderFullscreenToggleComponent } from './components/native-header-fullscreen-toggle.component';
import { BeeNativeThemeModeToggleComponent } from './components/native-theme-mode-toggle.component';
import type { BeeTemplateHeaderElementConfig, BeeTemplateHeaderMenuItem } from './header-config.types';

export const NATIVE_TEMPLATE_ELEMENTS = [
  'user-avatar',
  'user-avatar-identity',
  'user-dropdown',
  'user-dropdown-slide',
  'user-dropdown-panel',
  'header-sidebar-toggle',
  'header-fullscreen-toggle',
  'theme-mode-toggle',
  'notification-bell',
  'notification-dropdown',
  'header-sidebar-edge-toggle',
  'sidebar-navigation',
  'sidebar-hover-navigation',
] as const;

export type BeeNativeTemplateElementId = typeof NATIVE_TEMPLATE_ELEMENTS[number];

export function isNativeTemplateElement(id: string): id is BeeNativeTemplateElementId {
  return (NATIVE_TEMPLATE_ELEMENTS as readonly string[]).includes(id);
}

export interface BeeNativeHeaderContext {
  initials: string;
  name: string;
  role: string;
  email: string;
  imageUrl: string;
  colorClass: string;
  accessToken: string;
  tenantId: string;
  menuItems: ReadonlyArray<BeeTemplateHeaderMenuItem>;
  unreadCount: number;
}

export interface BeeNativeHeaderOutletCallbacks {
  toggleGroup(group: string): void;
  closeGroup(group: string): void;
  routeRequested(route: string): void;
  logout(): void;
  unreadCountChange(count: number): void;
  notificationSelected(notification: unknown): void;
}

export type BeeNativeHeaderOutputAction =
  | 'toggle-group'
  | 'close-group'
  | 'route'
  | 'logout'
  | 'unread-count'
  | 'notification-selected';

export interface BeeNativeHeaderSlotDefinition {
  component: Type<unknown>;
  inputs(context: BeeNativeHeaderContext, config: BeeTemplateHeaderElementConfig, open: boolean): Record<string, unknown>;
  outputs: Record<string, BeeNativeHeaderOutputAction>;
}

function selectedMenuItems(context: BeeNativeHeaderContext, config: BeeTemplateHeaderElementConfig): ReadonlyArray<BeeTemplateHeaderMenuItem> {
  const items = config.menuItemIds
    ? config.menuItemIds
      .map(id => context.menuItems.find(item => item.id === id))
      .filter((item): item is BeeTemplateHeaderMenuItem => item !== undefined)
    : context.menuItems;
  return items.map(item => ({
      ...item,
      icon: (item.id === 'sign-out' ? config.logoutIcon
        : item.id === 'profile' ? config.profileIcon
        : config.menuIcons?.[item.id]) ?? item.icon
    }));
}

const sharedAvatarInputs = (context: BeeNativeHeaderContext, config: BeeTemplateHeaderElementConfig, open: boolean) => ({
  initials: context.initials,
  name: context.name,
  imageUrl: context.imageUrl,
  classes: config.classes ?? '',
  colorClass: context.colorClass,
  expanded: open
});

const sharedDropdownInputs = (context: BeeNativeHeaderContext, config: BeeTemplateHeaderElementConfig, open: boolean) => ({
  open,
  classes: config.classes ?? '',
  items: selectedMenuItems(context, config)
});

/**
 * Single source of truth mapping template element IDs to Angular implementations.
 * Header composition code must resolve components through this registry and never
 * import concrete avatar/dropdown/notification implementations itself.
 */
export const NATIVE_HEADER_SLOT_REGISTRY: Partial<Record<BeeNativeTemplateElementId, BeeNativeHeaderSlotDefinition>> = {
  'user-avatar': {
    component: BeeNativeUserAvatarComponent,
    inputs: sharedAvatarInputs,
    outputs: { activate: 'toggle-group' }
  },
  'user-avatar-identity': {
    component: BeeNativeUserAvatarIdentityComponent,
    inputs: (context, config, open) => ({
      ...sharedAvatarInputs(context, config, open),
      role: context.role
    }),
    outputs: { activate: 'toggle-group' }
  },
  'user-dropdown': {
    component: BeeNativeUserDropdownComponent,
    inputs: sharedDropdownInputs,
    outputs: { closed: 'close-group', routeRequested: 'route', logout: 'logout' }
  },
  'user-dropdown-slide': {
    component: BeeNativeUserDropdownSlideComponent,
    inputs: (context, config, open) => ({
      ...sharedDropdownInputs(context, config, open),
      showIdentity: config.showIdentity ?? false,
      initials: context.initials,
      name: context.name,
      email: context.email,
      classes: config.presentation?.root ?? config.classes ?? '',
      openClasses: config.presentation?.open ?? '',
      closedClasses: config.presentation?.closed ?? '',
      identityClasses: config.presentation?.identity ?? '',
      avatarClasses: config.presentation?.avatar ?? '',
      identityContentClasses: config.presentation?.identityContent ?? '',
      nameClasses: config.presentation?.name ?? '',
      emailClasses: config.presentation?.email ?? '',
      itemClasses: config.presentation?.item ?? '',
      iconSize: config.presentation?.iconSize ?? '16px',
    }),
    outputs: { closed: 'close-group', routeRequested: 'route', logout: 'logout' }
  },
  'user-dropdown-panel': {
    component: BeeNativeUserDropdownPanelComponent,
    inputs: (context, config, open) => ({ open, items: selectedMenuItems(context, config) }),
    outputs: { closed: 'close-group', routeRequested: 'route', logout: 'logout' }
  },
  'notification-bell': {
    component: BeeNativeNotificationBellComponent,
    inputs: (context, _config, open) => ({ open, unreadCount: context.unreadCount }),
    outputs: { toggleRequested: 'toggle-group' }
  },
  'notification-dropdown': {
    component: BeeNativeNotificationDropdownComponent,
    inputs: (context, _config, open) => ({ open, accessToken: context.accessToken, tenantId: context.tenantId }),
    outputs: { closed: 'close-group', unreadCountChange: 'unread-count', notificationSelected: 'notification-selected', showAllRequested: 'route' }
  },
  'header-fullscreen-toggle': {
    component: BeeNativeHeaderFullscreenToggleComponent,
    inputs: (_context, config) => ({ classes: config.classes ?? '' }),
    outputs: {}
  },
  'theme-mode-toggle': {
    component: BeeNativeThemeModeToggleComponent,
    inputs: () => ({}),
    outputs: {}
  }
};

export function nativeHeaderSlotDefinition(id: BeeNativeTemplateElementId): BeeNativeHeaderSlotDefinition | undefined {
  return NATIVE_HEADER_SLOT_REGISTRY[id];
}
