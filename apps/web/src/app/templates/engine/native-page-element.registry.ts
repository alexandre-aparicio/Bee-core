/**
 * Native page composition elements owned by the template engine.
 * Templates may style these elements; their structure and content remain engine-owned.
 */
export const NATIVE_TEMPLATE_PAGE_ELEMENTS = [
  'page-header-container',
  'page-breadcrumb',
  'page-heading',
] as const;

export type BeeNativeTemplatePageElementId = typeof NATIVE_TEMPLATE_PAGE_ELEMENTS[number];

export function isNativeTemplatePageElement(id: string): id is BeeNativeTemplatePageElementId {
  return (NATIVE_TEMPLATE_PAGE_ELEMENTS as readonly string[]).includes(id);
}
