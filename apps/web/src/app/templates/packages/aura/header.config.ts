import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

export const AURA_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  elements: {
    'user-avatar-identity': {
      classes: 'tw:rounded-full'
    },
    'user-dropdown-slide': {
      profileIcon: 'circle-user',
      logoutIcon: 'door-open'
    }
  }
};
