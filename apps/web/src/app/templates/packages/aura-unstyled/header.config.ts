import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

/** Aura Unstyled selects engine components without template-specific visual classes. */
export const AURA_UNSTYLED_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  composition: 'header-sidebar-toggle',
  slots: {
    right: [
      { id: 'theme-mode', elements: [{ element: 'theme-mode-toggle' }] },
      { id: 'fullscreen', elements: [{ element: 'header-fullscreen-toggle' }] },
      {
        id: 'user-menu',
        elements: [
          { element: 'user-avatar-identity', group: 'user-menu' },
          { element: 'user-dropdown-slide', group: 'user-menu', config: { showIdentity: true, menuItemIds: ['profile', 'tenant-profile', 'sign-out'] } }
        ]
      }
    ]
  }
};
