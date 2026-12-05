/**
 * Native pages owned by the template engine.
 * Templates choose their visual language; page structure and behavior stay in the engine/Core.
 */
export const NATIVE_TEMPLATE_PAGES = [
  { id: 'profile', path: '/dashboard/profile', title: 'Profile' },
  { id: 'account-settings', path: '/dashboard/account-settings', title: 'Account Setting' },
  { id: 'activity-log', path: '/dashboard/activity-log', title: 'Activity Log' },
] as const;

export type BeeNativeTemplatePageId = typeof NATIVE_TEMPLATE_PAGES[number]['id'];

export function nativeTemplatePageForPath(path: string) {
  return NATIVE_TEMPLATE_PAGES.find(page => page.path === path) ?? null;
}
