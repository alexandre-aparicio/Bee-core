import type { BeeTemplateProfileConfig } from '../../engine/profile-config.types';

export const OBSIDIAN_PROFILE_CONFIG: BeeTemplateProfileConfig = {
  elements: {
    personal: 'form-user-profile-modal',
    account: 'profile-account-card',
    workspace: 'profile-workspace-card'
  }
  // No Profile CSS is defined for Obsidian: engine Tailwind defaults are used.
};
