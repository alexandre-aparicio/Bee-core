import type { BeeTemplateManifest } from '../../template.types';

export const AURA_UNSTYLED_MANIFEST: BeeTemplateManifest = {
  id: 'aura-unstyled',
  name: 'Aura Unstyled',
  version: '1.0.0',
  target: 'dashboard',
  description: 'Aura structure and native elements using only the template engine defaults.',
  builtIn: true,
  layout: 'dashboard.aura-unstyled',
  componentId: 'BeeNativeTemplateLayoutComponent',
  appearanceModes: ['light', 'dark'],
  defaultMode: 'light',
  slots: ['header', 'content']
};
