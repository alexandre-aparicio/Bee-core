import type { BeeTemplateProfileConfig } from '../../engine/profile-config.types';

export const AURA_PROFILE_CONFIG: BeeTemplateProfileConfig = {
  elements: {
    personal: 'form-user-profile',
    account: 'profile-account-card',
    workspace: 'profile-workspace-card'
  },
  layout: {
    classes: 'bee-profile-grid--aura',
    personalClasses: 'bee-profile-personal--aura'
  }
};
