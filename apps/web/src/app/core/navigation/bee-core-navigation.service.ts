import { Injectable } from '@angular/core';
import { BeeI18nService } from '../../i18n/bee-i18n.service';
import { BeePluginFrontendRegistry } from '../../plugins/plugin-frontend-registry.service';

import type {
  BeeCoreNavigationChild,
  BeeCoreNavigationGroup,
  BeeCoreNavigationItem,
  BeeCoreNavigationModel,
  BeeCoreSettingsNavigationItem,
  BeeCoreUserMenuItem
} from '../../contracts/navigation.types';
export type {
  BeeCoreNavigationChild,
  BeeCoreNavigationGroup,
  BeeCoreNavigationItem,
  BeeCoreNavigationModel,
  BeeCoreSettingsNavigationItem
} from '../../contracts/navigation.types';

const CORE_SECTION_ROUTES: Record<string, string> = {
  dashboard: '/dashboard',
  profile: '/dashboard/profile',
  'account-settings': '/dashboard/account-settings',
  'activity-log': '/dashboard/activity-log',
  plugins: '/dashboard/plugins',
  organization: '/dashboard/organization',
  'organization-company': '/dashboard/organization/company',
  'organization-users': '/dashboard/organization/users',
  'organization-teams': '/dashboard/organization/teams',
  'organization-roles': '/dashboard/organization/roles',
  activity: '/dashboard/activity',
  mail: '/dashboard/mail',
  notifications: '/dashboard/notifications',
  messages: '/dashboard/messages',
  'settings-general': '/dashboard/settings/general',
  'settings-tenants': '/dashboard/settings/tenants',
  'settings-users': '/dashboard/settings/users',
  'settings-roles': '/dashboard/settings/roles-permissions',
  'settings-plugins': '/dashboard/settings/plugins',
  'settings-plans': '/dashboard/settings/plans-licensing',
  'settings-security': '/dashboard/settings/security',
  'settings-infrastructure': '/dashboard/settings/infrastructure',
  'settings-localization': '/dashboard/settings/localization',
  'themes-dashboard': '/dashboard/themes',
  'themes-public': '/dashboard/public-theme',
  branding: '/dashboard/branding',
  domains: '/dashboard/domains',
  integrations: '/dashboard/integrations',
  security: '/dashboard/security',
  system: '/dashboard/system'
};

const SETTINGS_SECTIONS = [
  { id: 'settings-general', icon: 'general' },
  { id: 'settings-tenants', icon: 'tenants' },
  { id: 'settings-roles', icon: 'roles' },
  { id: 'settings-users', icon: 'users' },
  { id: 'settings-plugins', icon: 'plugins' },
  { id: 'settings-plans', icon: 'plans' },
  { id: 'settings-security', icon: 'security' },
  { id: 'settings-infrastructure', icon: 'infrastructure' },
  { id: 'settings-localization', icon: 'localization' }
] as const;

/**
 * Core owns the available navigation model and access filtering.
 * The template engine only renders the resulting groups and entries.
 */
@Injectable({ providedIn: 'root' })
export class BeeCoreNavigationService {
  constructor(
    private readonly i18n: BeeI18nService,
    private readonly plugins: BeePluginFrontendRegistry
  ) {}

  /** Core owns the user-menu catalog and applies tenant/platform role visibility. */
  userMenuItems(role: string, isPlatformAdmin: boolean): BeeCoreUserMenuItem[] {
    const normalizedRole = (role || '').toLowerCase();
    const canManageTenant = isPlatformAdmin || ['owner', 'admin'].includes(normalizedRole);
    const items: BeeCoreUserMenuItem[] = [
      { id: 'profile', label: this.i18n.t('profile.profile'), route: '/dashboard/profile', icon: 'user' },
      { id: 'sign-out', label: 'Sign Out', icon: 'logout', action: 'logout' }
    ];
    if (canManageTenant) {
      items.splice(1, 0, {
        id: 'tenant-profile',
        label: 'Tenant Profile',
        route: '/dashboard/organization/company',
        icon: 'company'
      });
    }
    return items;
  }

  settingsItems(role: string, isPlatformAdmin: boolean): BeeCoreSettingsNavigationItem[] {
    const normalizedRole = (role || '').toLowerCase();
    const allowed = isPlatformAdmin
      ? SETTINGS_SECTIONS.map(item => item.id)
      : ['owner', 'admin'].includes(normalizedRole)
        ? ['settings-general', 'settings-plugins', 'settings-security', 'settings-localization']
        : ['settings-localization'];

    return SETTINGS_SECTIONS
      .filter(item => allowed.includes(item.id))
      .map(item => {
        const suffix = item.id.replace('settings-', '');
        const labelKey = 'settings:section.' + suffix;
        return {
          ...item,
          labelKey,
          label: this.i18n.t(labelKey),
          description: this.i18n.t(labelKey + '.description'),
          route: CORE_SECTION_ROUTES[item.id]
        };
      });
  }

  navigationItems(activePluginIds: readonly string[], role: string): BeeCoreNavigationItem[] {
    const normalizedRole = (role || '').toLowerCase();
    const pluginItems: BeeCoreNavigationItem[] = this.plugins.navigation(activePluginIds).map(item => ({
      id: item.id,
      label: this.i18n.locale === 'es' ? item.labelEs : item.label,
      labelKey: '',
      icon: item.icon,
      group: item.group,
      route: item.route,
      children: (item.children ?? [])
        .filter(child => !child.visibleRoles || child.visibleRoles.includes(normalizedRole))
        .map(child => ({
          id: child.id,
          label: child.labelsByRole?.[normalizedRole]?.[this.i18n.locale] ??
            (this.i18n.locale === 'es' ? child.labelEs : child.label),
          icon: item.icon,
          description: undefined,
          route: child.route
        }))
    }));

    const items: BeeCoreNavigationItem[] = [
      { id: 'dashboard', label: this.i18n.t('nav.dashboard'), labelKey: 'nav.dashboard', icon: 'dashboard', group: 'WORKSPACE', children: [], route: CORE_SECTION_ROUTES.dashboard },
      ...pluginItems,
      { id: 'organization', label: this.i18n.t('nav.organization'), labelKey: 'nav.organization', icon: 'organization', group: 'WORKSPACE', children: [], route: CORE_SECTION_ROUTES.organization },
      { id: 'activity', label: this.i18n.t('nav.activity'), labelKey: 'nav.activity', icon: 'activity', group: 'WORKSPACE', children: [], route: CORE_SECTION_ROUTES.activity },
      { id: 'mail', label: this.i18n.t('nav.mail'), labelKey: 'nav.mail', icon: 'mail', group: 'WORKSPACE', children: [], route: CORE_SECTION_ROUTES.mail },
      { id: 'notifications', label: this.i18n.t('nav.notifications'), labelKey: 'nav.notifications', icon: 'notifications', group: 'WORKSPACE', children: [], route: CORE_SECTION_ROUTES.notifications },
      { id: 'settings', label: this.i18n.t('nav.settings'), labelKey: 'nav.settings', icon: 'settings', group: 'SYSTEM', children: [], route: '/dashboard/settings' }
    ];

    const canReadActivity = ['owner', 'admin'].includes(normalizedRole);
    return items.filter(item => item.id !== 'activity' || canReadActivity);
  }

  routeForSection(sectionId: string): string | undefined {
    return CORE_SECTION_ROUTES[sectionId] ?? this.plugins.routeForSection(sectionId);
  }

  sectionForPath(path: string): string | undefined {
    const pluginSection = this.plugins.sectionForPath(path);
    if (pluginSection) return pluginSection;
    return Object.entries(CORE_SECTION_ROUTES).find(([, route]) => route === path)?.[0];
  }

  navigationGroupForSection(sectionId: string): string | undefined {
    if (sectionId.startsWith('settings-')) return 'settings';
    if (['notifications', 'messages', 'mail'].includes(sectionId)) return 'notifications';
    if (sectionId.startsWith('organization-')) return 'organization';
    return this.plugins.navigationGroupForSection(sectionId);
  }

  groups(items: readonly BeeCoreNavigationItem[]): BeeCoreNavigationGroup[] {
    return [...new Set(items.map(item => item.group))]
      .map(id => ({ id, label: this.i18n.t('nav.group.' + id.toLowerCase()) }));
  }

  sidebarItems(
    items: readonly BeeCoreNavigationItem[],
    role: string,
    isPlatformAdmin: boolean
  ): BeeCoreNavigationItem[] {
    const settings = this.settingsItems(role, isPlatformAdmin);
    return items
      .filter(item => item.id !== 'mail')
      .map(item => {
        let children: BeeCoreNavigationChild[] = item.children.map(child => ({
          ...child,
          icon: child.icon || item.icon
        }));

        if (item.id === 'organization') {
          children = [
            { id: 'organization-company', label: this.i18n.t('organization:company'), icon: 'company', route: CORE_SECTION_ROUTES['organization-company'] },
            { id: 'organization-users', label: this.i18n.t('organization:users'), icon: 'users', route: CORE_SECTION_ROUTES['organization-users'] },
            { id: 'organization-teams', label: this.i18n.t('organization:teams'), icon: 'teams', route: CORE_SECTION_ROUTES['organization-teams'] },
            { id: 'organization-roles', label: this.i18n.t('organization:roles'), icon: 'roles', route: CORE_SECTION_ROUTES['organization-roles'] }
          ];
        } else if (item.id === 'notifications') {
          children = [
            { id: 'notifications', label: this.i18n.t('notifications:center'), icon: 'notifications', route: CORE_SECTION_ROUTES.notifications },
            { id: 'messages', label: this.i18n.t('notifications:chat'), icon: 'mail', route: CORE_SECTION_ROUTES.messages },
            { id: 'mail', label: this.i18n.t('notifications:email'), icon: 'mail', route: CORE_SECTION_ROUTES.mail }
          ];
        } else if (item.id === 'settings') {
          children = settings.map(setting => ({
            id: setting.id,
            label: setting.label,
            icon: setting.icon,
            description: setting.description,
            route: setting.route
          }));
        }

        return {
          ...item,
          children,
          defaultChildId: children[0]?.id ?? item.id
        };
      });
  }
  sidebarNavigation(
    activePluginIds: readonly string[],
    role: string,
    isPlatformAdmin: boolean
  ): BeeCoreNavigationModel {
    const navigationItems = this.navigationItems(activePluginIds, role);
    return {
      groups: this.groups(navigationItems),
      items: this.sidebarItems(navigationItems, role, isPlatformAdmin)
    };
  }

}
