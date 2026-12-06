import type { BeeNativeTemplateElementId } from './native-element.registry';

export type BeeTemplateMenuIcon =
  | 'user' | 'circle-user' | 'id-card' | 'sliders-horizontal'
  | 'chart-no-axes-combined' | 'settings' | 'activity' | 'log-out'
  | 'door-open' | 'arrow-right-from-line' | 'company' | 'logout';

import type { BeeCoreUserMenuItem } from '../../contracts/navigation.types';

export type BeeTemplateHeaderMenuItem = BeeCoreUserMenuItem & { icon: BeeTemplateMenuIcon };

export interface BeeTemplateHeaderElementConfig {
  classes?: string;
  route?: string;
  profileIcon?: BeeTemplateMenuIcon;
  logoutIcon?: BeeTemplateMenuIcon;
  menuIcons?: Partial<Record<string, BeeTemplateMenuIcon>>;
  showIdentity?: boolean;
  /** Ordered allow-list of Core menu item IDs selected by this template. */
  menuItemIds?: string[];
}

export type BeeTemplateHeaderCompositionId = 'header-sidebar-toggle' | 'header-sidebar-edge-toggle';
export type BeeTemplateHeaderSlotName = 'left' | 'center' | 'right';

export interface BeeTemplateHeaderSlotElement {
  element: BeeNativeTemplateElementId;
  /** Elements sharing a group share one open/close state. */
  group?: string;
  config?: BeeTemplateHeaderElementConfig;
}

export interface BeeTemplateHeaderSlotGroup {
  id: string;
  elements: BeeTemplateHeaderSlotElement[];
}

export type BeeTemplateHeaderSlots = Partial<Record<BeeTemplateHeaderSlotName, BeeTemplateHeaderSlotGroup[]>>;

export interface BeeTemplateHeaderConfig {
  composition: BeeTemplateHeaderCompositionId;
  slots?: BeeTemplateHeaderSlots;
  /** @deprecated Kept temporarily for third-party package compatibility. */
  elements?: Partial<Record<BeeNativeTemplateElementId, BeeTemplateHeaderElementConfig>>;
}
