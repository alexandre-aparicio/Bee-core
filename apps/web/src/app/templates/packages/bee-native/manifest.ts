import type { BeeTemplateManifest } from '../../template.types';

export const BEE_NATIVE_MANIFEST: BeeTemplateManifest = {
  id: 'bee-native',
  name: 'Bee Native',
  version: '0.1.0',
  target: 'dashboard',
  description: 'A fully independent native Tailwind dashboard template.',
  builtIn: true,
  layout: 'dashboard.bee-native',
  componentId: 'BeeNativePageComponent',
  appearanceModes: ['light', 'dark'],
  defaultMode: 'light',
  slots: []
};
