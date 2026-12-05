import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

/** Aura's native header composition without Aura-specific visual classes. */
export const AURA_UNSTYLED_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  composition: 'header-sidebar-toggle',
  elements: {
    'header-sidebar-toggle': {},
    'header-fullscreen-toggle': {},
    'theme-mode-toggle': {},
    'user-avatar-identity': {},
    'user-dropdown-slide': { showIdentity: true }
  }
};
