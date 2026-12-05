/**
 * Native page composition elements owned by the template engine.
 * Templates select registered elements and variants; their structure remains engine-owned.
 */
export const NATIVE_TEMPLATE_PAGE_ELEMENTS = [
  'page-header-container',
  'page-breadcrumb',
  'page-heading',
  'profile-card',
  'profile-grid',
  'form-user-profile',
  'form-user-profile-modal',
  'details-list',
  'info-note',
  'feedback-message',
] as const;

export type BeeNativeTemplatePageElementId = typeof NATIVE_TEMPLATE_PAGE_ELEMENTS[number];

export function isNativeTemplatePageElement(id: string): id is BeeNativeTemplatePageElementId {
  return (NATIVE_TEMPLATE_PAGE_ELEMENTS as readonly string[]).includes(id);
}
