/**
 * Presentation-neutral context consumed by dashboard template packages.
 *
 * Core owns the state and commands behind this contract. A template may render
 * the supplied state and invoke commands, but must not implement authorization,
 * navigation policy, API access or feature business logic.
 */
export interface DashboardTemplateContext {
  readonly menuOpen: boolean;
  readonly activeSection: string;
  readonly expandedMenuId: string;
  readonly userMenuOpen: boolean;

  readonly auth: {
    accessToken?: string | null;
    [key: string]: unknown;
  } | null;

  readonly companies: ReadonlyArray<{
    id: string;
    name: string;
    role: string;
    active: boolean;
  }>;
  readonly activeCompanyId: string;
  readonly activeCompanyName: string;
  readonly activeCompanyRole: string;
  readonly companyError: string;
  readonly companyBusy: boolean;

  readonly activePlugins: ReadonlyArray<string>;
  readonly avatarInitials: string;
  readonly firstName: string;
  readonly sectionTitle: string;
  readonly platformTenantId: string;
  readonly settingsComponentSection: string;
  readonly isPlatformAdmin: boolean;
  readonly canManagePlugins: boolean;
  readonly canManageAppearance: boolean;

  readonly settingsNavigationItems: ReadonlyArray<{
    id: string;
    label: string;
    labelKey: string;
    icon: string;
    description: string;
  }>;
  readonly navigationItems: ReadonlyArray<{
    id: string;
    label: string;
    labelKey: string;
    icon: string;
    group: string;
    children: ReadonlyArray<{
      id: string;
      label: string;
      route: string;
    }>;
  }>;
  readonly visibleMenuGroups: ReadonlyArray<string>;

  t(key: string): string;
  dashboardThemeMode(): 'light' | 'dark';
  toggleDashboardThemeMode(): void;
  toggleMenu(): void;
  toggleNavigationMenu(menuId: string): void;
  toggleUserMenu(): void;
  isNavigationItemActive(item: { id: string; children: ReadonlyArray<{ id: string }> }): boolean;
  navigateSection(id: string): void;
  navigatePlatformManage(tenantId: string): void;
  navigatePlatformList(): void;
  switchCompany(companyId: string): Promise<void>;
  loadCompanies(): Promise<void>;
  logout(): Promise<void>;
  setActivePlugins(pluginIds: string[]): void;
  pluginIdsForSection(sectionId: string): string[];
}
