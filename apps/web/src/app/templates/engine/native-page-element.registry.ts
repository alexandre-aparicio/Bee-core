/**
 * Complete, reusable page elements owned by the template engine.
 * Inputs, labels, buttons, dialogs and feedback remain internal to each element.
 */
export const NATIVE_TEMPLATE_PAGE_ELEMENTS = [
  'page-header-container',
  'page-breadcrumb',
  'page-heading',
  'form-user-profile',
  'form-user-profile-modal',
  'profile-account-card',
  'profile-workspace-card',
] as const;

export type BeeNativeTemplatePageElementId = typeof NATIVE_TEMPLATE_PAGE_ELEMENTS[number];

export function isNativeTemplatePageElement(id: string): id is BeeNativeTemplatePageElementId {
  return (NATIVE_TEMPLATE_PAGE_ELEMENTS as readonly string[]).includes(id);
}
