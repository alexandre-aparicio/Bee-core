import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

export const AURA_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  elements: {
    'user-avatar-identity': {
      classes: 'bee-header-avatar--aura'
    },
    'notification-button': { route: '/dashboard/notifications' },
    'settings-button': { route: '/dashboard/account-settings' },
    'user-dropdown-slide': {
      classes: 'bee-header-dropdown--aura',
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
