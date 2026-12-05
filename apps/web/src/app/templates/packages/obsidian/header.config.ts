import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

export const OBSIDIAN_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  composition: 'header-sidebar-edge-toggle',
  elements: {
    'header-sidebar-edge-toggle': {},
    'user-avatar': {
      
    },
    'user-dropdown': {
            profileIcon: 'user',
      logoutIcon: 'log-out'
    }
  }
};
