/**
 * Native elements owned by the template engine.
 * Templates may only provide presentation overrides for IDs in this registry.
 */
export const NATIVE_TEMPLATE_ELEMENTS = [
  'user-avatar',
] as const;

export type BeeNativeTemplateElementId = typeof NATIVE_TEMPLATE_ELEMENTS[number];

export function isNativeTemplateElement(id: string): id is BeeNativeTemplateElementId {
  return (NATIVE_TEMPLATE_ELEMENTS as readonly string[]).includes(id);
}
