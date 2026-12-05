/**
 * Native elements owned by the template engine.
 * Templates may configure only elements registered here. Missing entries are
 * intentionally absent from that template; no visibility flags are required.
 */
export const NATIVE_TEMPLATE_ELEMENTS = [
  'user-avatar',
  'user-role',
  'user-name',
  'user-dropdown',
] as const;

export type BeeNativeTemplateElementId = typeof NATIVE_TEMPLATE_ELEMENTS[number];

export function isNativeTemplateElement(id: string): id is BeeNativeTemplateElementId {
  return (NATIVE_TEMPLATE_ELEMENTS as readonly string[]).includes(id);
}
