import type { BeeNativeTemplateElementId } from './native-element.registry';

export type BeeTemplateMenuIcon =
  | 'user'
  | 'circle-user'
  | 'id-card'
  | 'sliders-horizontal'
  | 'chart-no-axes-combined'
  | 'settings'
  | 'activity'
  | 'log-out'
  | 'door-open'
  | 'arrow-right-from-line';

export interface BeeTemplateHeaderMenuItem {
  id: string;
  label: string;
  route: string;
  icon: BeeTemplateMenuIcon;
}

export interface BeeTemplateHeaderElementConfig {
  classes?: string;
  route?: string;
  profileIcon?: BeeTemplateMenuIcon;
  logoutIcon?: BeeTemplateMenuIcon;
  menuIcons?: Partial<Record<string, BeeTemplateMenuIcon>>;
  showIdentity?: boolean;
}

export type BeeTemplateHeaderCompositionId = 'header-sidebar-toggle' | 'header-sidebar-edge-toggle';

export interface BeeTemplateHeaderConfig {
  composition: BeeTemplateHeaderCompositionId;
  elements: Partial<Record<BeeNativeTemplateElementId, BeeTemplateHeaderElementConfig>>;
}
