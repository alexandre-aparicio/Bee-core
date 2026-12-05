import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

/** Aura's native header composition without Aura-specific visual classes. */
export const AURA_UNSTYLED_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  composition: 'header-sidebar-toggle',
  elements: {
    'header-sidebar-toggle': {},
    'header-fullscreen-toggle': {},
    'user-avatar-identity': {},
    'user-dropdown-slide': {
      showIdentity: true,
      menuItems: [
        { id: 'profile', label: 'Profile', route: '/dashboard/profile', icon: 'circle-user' },
        { id: 'account-settings', label: 'Account Setting', route: '/dashboard/account-settings', icon: 'settings' },
        { id: 'activity-log', label: 'Activity Log', route: '/dashboard/activity-log', icon: 'activity' }
      ],
      logoutIcon: 'door-open',
      logoutLabel: 'Sign Out'
    }
  }
};
