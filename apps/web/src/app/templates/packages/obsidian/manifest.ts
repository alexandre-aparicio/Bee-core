import type { BeeTemplateManifest } from '../../template.types';

export const OBSIDIAN_MANIFEST: BeeTemplateManifest = {
  id: 'obsidian',
  name: 'Obsidian',
  version: '1.0.0',
  target: 'dashboard',
  description: 'Uses a rounded-square avatar with its dropdown below.',
  builtIn: true,
  layout: 'dashboard.obsidian',
  componentId: 'BeeNativeTemplateLayoutComponent',
  appearanceModes: ['light', 'dark'],
  defaultMode: 'light',
  slots: ['header', 'content']
};
