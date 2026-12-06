import type { BeeNativePageHeaderElementId } from './native-page-header-element.registry';

export interface BeeTemplatePageHeaderConfig {
  elements: {
    breadcrumb: BeeNativePageHeaderElementId | null;
    heading: BeeNativePageHeaderElementId | null;
  };
}

export const DEFAULT_PAGE_HEADER_CONFIG: BeeTemplatePageHeaderConfig = {
  elements: {
    breadcrumb: 'page-breadcrumb',
    heading: 'page-heading'
  }
};
