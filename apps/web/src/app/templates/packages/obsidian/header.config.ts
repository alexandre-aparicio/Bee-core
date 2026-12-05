import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

export const OBSIDIAN_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  elements: {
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
