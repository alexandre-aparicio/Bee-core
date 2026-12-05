import type { BeeNativeTemplateProfileElementId } from './native-page-element.registry';

export type BeeNativeProfileFormVariant = 'form-user-profile' | 'form-user-profile-modal';

export interface BeeTemplateProfileConfig {
  elements: {
    personal: BeeNativeProfileFormVariant;
    account: 'profile-account-card';
    workspace: 'profile-workspace-card';
  };
  layout?: {
    classes?: string;
    personalClasses?: string;
  };
}

export const DEFAULT_PROFILE_CONFIG: BeeTemplateProfileConfig = {
  elements: {
    personal: 'form-user-profile',
    account: 'profile-account-card',
    workspace: 'profile-workspace-card'
  }
};
