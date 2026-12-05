import type { BeeTemplateManifest } from '../../template.types';

export const TAILWIND_MANIFEST: BeeTemplateManifest = {
  id: 'tailwind',
  name: 'Tailwind',
  version: '1.0.0',
  target: 'dashboard',
  previewUrl: '/assets/templates/tailwind/preview.svg',
  description: 'Native Tailwind-only dashboard shell.',
  builtIn: true,
  layout: 'dashboard.tailwind',
  componentId: 'BeeTailwindLayoutComponent',
  appearanceModes: ['light', 'dark'],
  defaultMode: 'light',
  slots: ['header', 'content']
};
