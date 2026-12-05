import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

export const AURA_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  elements: {
    'user-avatar-identity': {
      classes: 'bee-header-avatar--aura'
    },
    'user-dropdown-slide': {
      classes: 'bee-header-dropdown--aura',
      profileIcon: 'circle-user',
      logoutIcon: 'door-open'
    }
  }
};
