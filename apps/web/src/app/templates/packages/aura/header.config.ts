import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

export const AURA_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  composition: 'header-sidebar-toggle',
  slots: {
    right: [
      {
        id: 'notifications',
        elements: [
          { element: 'notification-bell', group: 'notifications' },
          { element: 'notification-dropdown', group: 'notifications' }
        ]
      },
      {
        id: 'fullscreen',
        elements: [{ element: 'header-fullscreen-toggle' }]
      },
      {
        id: 'user-menu',
        elements: [
          { element: 'user-avatar-identity', group: 'user-menu', config: { classes: 'bee-header-avatar--aura' } },
          {
            element: 'user-dropdown-slide',
            group: 'user-menu',
            config: {
              classes: 'bee-header-dropdown--aura aura-surface',
              showIdentity: true,
              menuItemIds: ['profile', 'tenant-profile', 'sign-out'],
              menuIcons: {
                profile: 'id-card',
                'account-settings': 'sliders-horizontal',
                'activity-log': 'chart-no-axes-combined'
              },
              logoutIcon: 'door-open'
            }
          }
        ]
      }
    ]
  }
};
