import { AURORA_MANIFEST } from './aurora/manifest';
import { EDITORIAL_MANIFEST } from './editorial/manifest';
import { STUDIO_MANIFEST } from './studio/manifest';
import { MIDNIGHT_MANIFEST } from './midnight/manifest';
import { PAPER_MANIFEST } from './paper/manifest';
import { GLASS_MANIFEST } from './glass/manifest';
import { OBSIDIAN_MANIFEST } from './obsidian/manifest';
import { AURA_MANIFEST } from './aura/manifest';
import { AURA_UNSTYLED_MANIFEST } from './aura-unstyled/manifest';
import { OBSIDIAN_HEADER_CONFIG } from './obsidian/header.config';
import { AURA_HEADER_CONFIG } from './aura/header.config';
import { AURA_UNSTYLED_HEADER_CONFIG } from './aura-unstyled/header.config';
import { OBSIDIAN_PROFILE_CONFIG } from './obsidian/profile.config';
import { AURA_PROFILE_CONFIG } from './aura/profile.config';
import { AURA_UNSTYLED_PROFILE_CONFIG } from './aura-unstyled/profile.config';
import { MIDNIGHT_SIDEBAR_CONFIG } from './midnight/sidebar.config';
import { PAPER_SIDEBAR_CONFIG } from './paper/sidebar.config';
import { GLASS_SIDEBAR_CONFIG } from './glass/sidebar.config';
import { OBSIDIAN_SIDEBAR_CONFIG } from './obsidian/sidebar.config';
import { AURA_SIDEBAR_CONFIG } from './aura/sidebar.config';
import { AURA_UNSTYLED_SIDEBAR_CONFIG } from './aura-unstyled/sidebar.config';
import type { BeeTemplateHeaderConfig } from '../engine/header-config.types';
import type { BeeTemplateProfileConfig } from '../engine/profile-config.types';
import type { BeeTemplateSidebarConfig } from '../engine/sidebar-config.types';
import type { BeeTemplatePageHeaderConfig } from '../engine/page-header-config.types';

export const BUILT_IN_TEMPLATES = [
  AURORA_MANIFEST,
  EDITORIAL_MANIFEST,
  MIDNIGHT_MANIFEST,
  PAPER_MANIFEST,
  OBSIDIAN_MANIFEST,
  AURA_MANIFEST,
  AURA_UNSTYLED_MANIFEST
];
export const PACKAGE_TEMPLATES = [STUDIO_MANIFEST, GLASS_MANIFEST];
export const BASE_TEMPLATE_IDS = BUILT_IN_TEMPLATES.map(template => template.id);
export const ALL_TEMPLATE_MANIFESTS = [...BUILT_IN_TEMPLATES, ...PACKAGE_TEMPLATES];

export const HEADER_CONFIGS: Record<string, BeeTemplateHeaderConfig> = {
  obsidian: OBSIDIAN_HEADER_CONFIG,
  aura: AURA_HEADER_CONFIG,
  'aura-unstyled': AURA_UNSTYLED_HEADER_CONFIG
};

export const PROFILE_CONFIGS: Record<string, BeeTemplateProfileConfig> = {
  obsidian: OBSIDIAN_PROFILE_CONFIG,
  aura: AURA_PROFILE_CONFIG,
  'aura-unstyled': AURA_UNSTYLED_PROFILE_CONFIG
};

export const PAGE_HEADER_CONFIGS: Record<string, BeeTemplatePageHeaderConfig> = {
  obsidian: { elements: { breadcrumb: 'page-breadcrumb', heading: 'page-heading' } },
  aura: { elements: { breadcrumb: 'page-breadcrumb', heading: 'page-heading' } },
  'aura-unstyled': { elements: { breadcrumb: 'page-breadcrumb', heading: 'page-heading' } }
};

export const SIDEBAR_CONFIGS: Record<string, BeeTemplateSidebarConfig> = {
  midnight: MIDNIGHT_SIDEBAR_CONFIG,
  paper: PAPER_SIDEBAR_CONFIG,
  glass: GLASS_SIDEBAR_CONFIG,
  obsidian: OBSIDIAN_SIDEBAR_CONFIG,
  aura: AURA_SIDEBAR_CONFIG,
  'aura-unstyled': AURA_UNSTYLED_SIDEBAR_CONFIG
};

export { BeeAuroraLayoutComponent } from './aurora/components/layout.component';
export { BeeEditorialLayoutComponent } from './editorial/components/layout.component';
export { BeeStudioLayoutComponent } from './studio/components/layout.component';
export { BeeMidnightLayoutComponent } from './midnight/components/layout.component';
export { BeePaperLayoutComponent } from './paper/components/layout.component';
export { BeeGlassLayoutComponent } from './glass/components/layout.component';
