import type { BeeTemplateManifest } from '../../template.types';

export const AURA_MANIFEST: BeeTemplateManifest = {
  id: 'aura',
  name: 'Aura',
  version: '1.0.0',
  target: 'dashboard',
  description: 'Keeps the native user avatar circular.',
  builtIn: true,
  layout: 'dashboard.aura',
  componentId: 'BeeNativeTemplateLayoutComponent',
  appearanceModes: ['light', 'dark'],
  defaultMode: 'light',
  slots: ['header', 'content']
};
