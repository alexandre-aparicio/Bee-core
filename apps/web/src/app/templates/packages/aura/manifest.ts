import type { BeeTemplateManifest } from '../../template.types';

export const AURA_MANIFEST: BeeTemplateManifest = {
  id: 'aura',
  name: 'Aura',
  version: '1.0.0',
  target: 'dashboard',
  description: 'Shows a circular avatar with role and name, and opens its dropdown to the right.',
  builtIn: true,
  layout: 'dashboard.aura',
  componentId: 'BeeNativeTemplateLayoutComponent',
  appearanceModes: ['light', 'dark'],
  defaultMode: 'light',
  slots: ['header', 'content']
};
