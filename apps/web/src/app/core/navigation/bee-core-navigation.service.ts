import { Injectable } from '@angular/core';
import { BeeI18nService } from '../../i18n/bee-i18n.service';
import { BeePluginFrontendRegistry } from '../../plugins/plugin-frontend-registry.service';

export interface BeeCoreNavigationChild {
  id: string;
  label: string;
  icon: string;
  description?: string;
}

export interface BeeCoreNavigationItem {
  id: string;
  label: string;
  labelKey: string;
  icon: string;
  group: string;
  children: BeeCoreNavigationChild[];
}

export interface BeeCoreNavigationGroup {
  id: string;
  label: string;
}

export interface BeeCoreSettingsNavigationItem {
  id: string;
  label: string;
  labelKey: string;
  icon: string;
  description: string;
}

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
          description: this.i18n.t(labelKey + '.description')
        };
      });
  }

  navigationItems(activePluginIds: readonly string[], role: string, isPlatformAdmin: boolean): BeeCoreNavigationItem[] {
    const normalizedRole = (role || '').toLowerCase();
    const pluginItems: BeeCoreNavigationItem[] = this.plugins.navigation(activePluginIds).map(item => ({
      id: item.id,
      label: this.i18n.locale === 'es' ? item.labelEs : item.label,
      labelKey: '',
      icon: item.icon,
      group: item.group,
      children: (item.children ?? [])
        .filter(child => !child.visibleRoles || child.visibleRoles.includes(normalizedRole))
        .map(child => ({
          id: child.id,
          label: child.labelsByRole?.[normalizedRole]?.[this.i18n.locale] ??
            (this.i18n.locale === 'es' ? child.labelEs : child.label),
          icon: item.icon,
          description: undefined
        }))
    }));

    const items: BeeCoreNavigationItem[] = [
      { id: 'dashboard', label: this.i18n.t('nav.dashboard'), labelKey: 'nav.dashboard', icon: 'dashboard', group: 'WORKSPACE', children: [] },
      ...pluginItems,
      { id: 'organization', label: this.i18n.t('nav.organization'), labelKey: 'nav.organization', icon: 'organization', group: 'WORKSPACE', children: [] },
      { id: 'activity', label: this.i18n.t('nav.activity'), labelKey: 'nav.activity', icon: 'activity', group: 'WORKSPACE', children: [] },
      { id: 'mail', label: this.i18n.t('nav.mail'), labelKey: 'nav.mail', icon: 'mail', group: 'WORKSPACE', children: [] },
      { id: 'notifications', label: this.i18n.t('nav.notifications'), labelKey: 'nav.notifications', icon: 'notifications', group: 'WORKSPACE', children: [] },
      { id: 'settings', label: this.i18n.t('nav.settings'), labelKey: 'nav.settings', icon: 'settings', group: 'SYSTEM', children: [] }
    ];

    const canReadActivity = isPlatformAdmin || ['owner', 'admin'].includes(normalizedRole);
    return items.filter(item => item.id !== 'activity' || canReadActivity);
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
        if (item.id === 'organization') return {
          ...item,
          children: [
            { id: 'organization-company', label: this.i18n.t('organization:company'), icon: 'company' },
            { id: 'organization-users', label: this.i18n.t('organization:users'), icon: 'users' },
            { id: 'organization-teams', label: this.i18n.t('organization:teams'), icon: 'teams' },
            { id: 'organization-roles', label: this.i18n.t('organization:roles'), icon: 'roles' }
          ]
        };
        if (item.id === 'notifications') return {
          ...item,
          children: [
            { id: 'notifications', label: this.i18n.t('notifications:center'), icon: 'notifications' },
            { id: 'messages', label: this.i18n.t('notifications:chat'), icon: 'mail' },
            { id: 'mail', label: this.i18n.t('notifications:email'), icon: 'mail' }
          ]
        };
        if (item.id === 'settings') return {
          ...item,
          children: settings.map(setting => ({
            id: setting.id,
            label: setting.label,
            icon: setting.icon,
            description: setting.description
          }))
        };
        return {
          ...item,
          children: item.children.map(child => ({ ...child, icon: child.icon || item.icon }))
        };
      });
  }
}
