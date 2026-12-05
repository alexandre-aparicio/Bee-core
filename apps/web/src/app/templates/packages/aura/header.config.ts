import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

export const AURA_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  elements: {
    'user-avatar': {
      classes: 'tw:rounded-full'
    },
    'user-role': {},
    'user-name': {},
    'user-dropdown': {
      placement: 'right'
    }
  }
};
