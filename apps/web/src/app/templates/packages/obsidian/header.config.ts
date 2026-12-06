import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

export const OBSIDIAN_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  composition: 'header-sidebar-edge-toggle',
  slots: {
    right: [
      {
        id: 'user-menu',
        elements: [
          { element: 'user-avatar', group: 'user-menu' },
          {
            element: 'user-dropdown',
            group: 'user-menu',
            config: { profileIcon: 'user', logoutIcon: 'log-out', menuItemIds: ['profile', 'tenant-profile', 'sign-out'] }
          }
        ]
      }
    ]
  }
};
