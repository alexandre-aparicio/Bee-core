import type { Type } from '@angular/core';
import { BeeNativePageBreadcrumbComponent } from './components/native-page-breadcrumb.component';
import { BeeNativePageHeadingComponent } from './components/native-page-heading.component';

export const NATIVE_PAGE_HEADER_ELEMENTS = ['page-breadcrumb', 'page-heading'] as const;
export type BeeNativePageHeaderElementId = typeof NATIVE_PAGE_HEADER_ELEMENTS[number];

export interface BeeNativePageHeaderContext {
  titleKey: string;
  descriptionKey: string;
  breadcrumb: ReadonlyArray<{ labelKey: string }>;
}

export interface BeeNativePageHeaderElementDefinition {
  component: Type<unknown>;
  inputs(context: BeeNativePageHeaderContext): Record<string, unknown>;
}

/** Central mapping from template-selectable page-header elements to implementations. */
export const NATIVE_PAGE_HEADER_ELEMENT_REGISTRY: Record<BeeNativePageHeaderElementId, BeeNativePageHeaderElementDefinition> = {
  'page-breadcrumb': {
    component: BeeNativePageBreadcrumbComponent,
    inputs: context => ({ items: context.breadcrumb })
  },
  'page-heading': {
    component: BeeNativePageHeadingComponent,
    inputs: context => ({ titleKey: context.titleKey, descriptionKey: context.descriptionKey })
  }
};

export function nativePageHeaderElementDefinition(id: BeeNativePageHeaderElementId): BeeNativePageHeaderElementDefinition {
  return NATIVE_PAGE_HEADER_ELEMENT_REGISTRY[id];
}
