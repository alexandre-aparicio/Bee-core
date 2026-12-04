import type { BeeTemplateManifest } from '../../template.types';

export const BEE_NATIVE_MANIFEST: BeeTemplateManifest = {
  id: 'nebula',
  name: 'Bee Nebula',
  version: '0.1.0',
  target: 'dashboard',
  description: 'A vivid blue, fully independent dashboard template.',
  builtIn: true,
  layout: 'dashboard.nebula',
  componentId: 'BeeNebulaPageComponent',
  appearanceModes: ['light', 'dark'],
  defaultMode: 'light',
  slots: []
};
