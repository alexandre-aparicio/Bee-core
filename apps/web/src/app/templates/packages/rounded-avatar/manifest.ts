import type { BeeTemplateManifest } from '../../template.types';

export const ROUNDED_AVATAR_MANIFEST: BeeTemplateManifest = {
  id: 'rounded-avatar',
  name: 'Rounded Avatar',
  version: '1.0.0',
  target: 'dashboard',
  description: 'Changes only the native user avatar shape.',
  builtIn: true,
  layout: 'dashboard.rounded-avatar',
  componentId: 'BeeNativeTemplateLayoutComponent',
  appearanceModes: ['light', 'dark'],
  defaultMode: 'light',
  slots: ['header', 'content'],
  elementStyles: {
    'user-avatar': 'tw:!rounded-xl'
  }
};
