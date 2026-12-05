import type { BeeNativeTemplateElementId } from './native-element.registry';

export type BeeTemplateDropdownPlacement = 'below' | 'right';

export interface BeeTemplateHeaderElementConfig {
  icon?: string;
  classes?: string;
  placement?: BeeTemplateDropdownPlacement;
}

export interface BeeTemplateHeaderConfig {
  elements: Partial<Record<BeeNativeTemplateElementId, BeeTemplateHeaderElementConfig>>;
}
