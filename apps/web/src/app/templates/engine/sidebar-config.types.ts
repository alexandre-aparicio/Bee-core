import type { BeeNativeTemplateElementId } from './native-element.registry';

export interface BeeTemplateSidebarConfig {
  element: Extract<BeeNativeTemplateElementId, 'sidebar-navigation'>;
  classes?: string;
}
