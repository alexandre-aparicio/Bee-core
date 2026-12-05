import type { BeeNativeTemplateElementId } from './native-element.registry';

export type BeeTemplateMenuIcon =
  | 'user'
  | 'circle-user'
  | 'id-card'
  | 'log-out'
  | 'door-open'
  | 'arrow-right-from-line';

export interface BeeTemplateHeaderElementConfig {
  classes?: string;
  profileIcon?: BeeTemplateMenuIcon;
  logoutIcon?: BeeTemplateMenuIcon;
}

export interface BeeTemplateHeaderConfig {
  elements: Partial<Record<BeeNativeTemplateElementId, BeeTemplateHeaderElementConfig>>;
}
