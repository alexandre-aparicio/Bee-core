import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

export const OBSIDIAN_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  elements: {
    'user-avatar': {
      classes: 'tw:!rounded-xl'
    },
    'user-dropdown': {
      profileIcon: 'user',
      logoutIcon: 'log-out'
    }
  }
};
