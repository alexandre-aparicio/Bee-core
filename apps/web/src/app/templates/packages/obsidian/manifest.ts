import type { BeeTemplateManifest } from '../../template.types';

export const OBSIDIAN_MANIFEST: BeeTemplateManifest = {
  id: 'obsidian',
  name: 'Obsidian',
  version: '1.0.0',
  target: 'dashboard',
  description: 'Changes only the native user avatar to a rounded square.',
  builtIn: true,
  layout: 'dashboard.obsidian',
  componentId: 'BeeNativeTemplateLayoutComponent',
  appearanceModes: ['light', 'dark'],
  defaultMode: 'light',
  slots: ['header', 'content'],
  elementStyles: {
    'user-avatar': 'tw:!rounded-xl'
  }
};
