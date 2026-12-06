/**
 * Native pages and their content metadata. Rendering primitives are shared by every page.
 */
export const NATIVE_TEMPLATE_PAGES = [
  {
    id: 'profile',
    path: '/dashboard/profile',
    titleKey: 'profile.page.title',
    descriptionKey: 'profile.page.subtitle',
    breadcrumb: [{ labelKey: 'page-header.breadcrumb.dashboard' }, { labelKey: 'page-header.breadcrumb.settings' }],
  },
  {
    id: 'account-settings',
    path: '/dashboard/account-settings',
    titleKey: 'account-settings.page.title',
    descriptionKey: 'account-settings.page.subtitle',
    breadcrumb: [{ labelKey: 'page-header.breadcrumb.dashboard' }, { labelKey: 'page-header.breadcrumb.settings' }],
  },
  {
    id: 'activity-log',
    path: '/dashboard/activity-log',
    titleKey: 'activity-log.page.title',
    descriptionKey: 'activity-log.page.subtitle',
    breadcrumb: [{ labelKey: 'page-header.breadcrumb.dashboard' }, { labelKey: 'page-header.breadcrumb.activity' }],
  },
] as const;

export type BeeNativeTemplatePageId = typeof NATIVE_TEMPLATE_PAGES[number]['id'];

export function nativeTemplatePageForPath(path: string) {
  return NATIVE_TEMPLATE_PAGES.find(page => page.path === path) ?? null;
}

export function nativeTemplatePageForId(id: BeeNativeTemplatePageId | null) {
  return NATIVE_TEMPLATE_PAGES.find(page => page.id === id) ?? null;
}
