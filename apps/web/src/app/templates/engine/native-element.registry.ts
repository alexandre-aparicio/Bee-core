/**
 * Native elements owned by the template engine.
 * Templates select the concrete native element they want to render.
 * Elements not declared by a template are not rendered.
 */
export const NATIVE_TEMPLATE_ELEMENTS = [
  'user-avatar',
  'user-avatar-identity',
  'user-dropdown',
  'user-dropdown-slide',
  'user-dropdown-panel',
  'header-sidebar-toggle',
  'header-fullscreen-toggle',
  'theme-mode-toggle',
  'notification-bell',
  'notification-dropdown',
  'header-sidebar-edge-toggle',
  'sidebar-navigation',
  'sidebar-hover-navigation',
] as const;

export type BeeNativeTemplateElementId = typeof NATIVE_TEMPLATE_ELEMENTS[number];

export function isNativeTemplateElement(id: string): id is BeeNativeTemplateElementId {
  return (NATIVE_TEMPLATE_ELEMENTS as readonly string[]).includes(id);
}
