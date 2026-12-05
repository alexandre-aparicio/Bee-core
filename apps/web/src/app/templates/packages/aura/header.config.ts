import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

export const AURA_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  composition: 'header-sidebar-toggle',
  elements: {
    'header-sidebar-toggle': {},
    'header-fullscreen-toggle': {},
    'user-avatar-identity': {
      classes: 'bee-header-avatar--aura'
    },
    'user-dropdown-slide': {
      classes: 'bee-header-dropdown--aura aura-surface',
      showIdentity: true,
      profileIcon: 'id-card',
      logoutIcon: 'door-open'
    }
  }
};
