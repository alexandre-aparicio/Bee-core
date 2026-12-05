import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

export const OBSIDIAN_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  composition: 'header-sidebar-edge-toggle',
  elements: {
    'header-sidebar-edge-toggle': {},
    'user-avatar': {
      classes: 'bee-header-avatar--obsidian'
    },
    'user-dropdown': {
      classes: 'bee-header-dropdown--obsidian',
      profileIcon: 'user',
      logoutIcon: 'log-out'
    }
  }
};
