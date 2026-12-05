import type { BeeTemplateProfileConfig } from '../../engine/profile-config.types';

/** Reuses Aura's selected native profile elements with engine-default styling. */
export const AURA_UNSTYLED_PROFILE_CONFIG: BeeTemplateProfileConfig = {
  elements: {
    personal: 'form-user-profile',
    account: 'profile-account-card',
    workspace: 'profile-workspace-card'
  }
};
