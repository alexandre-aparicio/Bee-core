import type { BeeNativeTemplateElementId } from './native-element.registry';
import type { BeeCoreUserMenuItem } from '../../contracts/navigation.types';

export type BeeTemplateMenuIcon =
  | 'user' | 'circle-user' | 'id-card' | 'sliders-horizontal'
  | 'chart-no-axes-combined' | 'settings' | 'activity' | 'log-out'
  | 'door-open' | 'arrow-right-from-line' | 'company' | 'logout';

export type BeeTemplateHeaderMenuItem = BeeCoreUserMenuItem & { icon: BeeTemplateMenuIcon };

export interface BeeTemplateHeaderElementPresentation {
  /** Root panel layout and surface classes. */
  root?: string;
  /** Open/closed transition state classes. */
  open?: string;
  closed?: string;
  /** Optional identity block and its child classes. */
  identity?: string;
  avatar?: string;
  identityContent?: string;
  name?: string;
  email?: string;
  /** Shared menu row classes for links and actions. */
  item?: string;
  /** Icon size passed to the shared icon library. */
  iconSize?: string;
}

export interface BeeTemplateHeaderElementConfig {
  classes?: string;
  /** Template-owned visual classes for elements that support presentation slots. */
  presentation?: BeeTemplateHeaderElementPresentation;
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
