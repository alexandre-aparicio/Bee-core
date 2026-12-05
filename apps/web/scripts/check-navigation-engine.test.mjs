import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = source('../src/app/app.component.ts');
const coreNavigation = source('../src/app/core/navigation/bee-core-navigation.service.ts');
const sidebar = source('../src/app/templates/engine/components/native-sidebar-navigation.component.ts');
const navigationTypes = source('../src/app/contracts/navigation.types.ts');
const dashboard = source('../src/app/templates/packages/shared/dashboard-page.component.ts');
const sidebarConfig = source('../src/app/templates/engine/sidebar-config.types.ts');
const appTemplate = source('../src/app/app.component.html');
const nativeLayout = source('../src/app/templates/engine/components/native-layout.component.css');

test('AppComponent delegates menu data and route resolution to Core', () => {
  assert.match(app, /BeeCoreNavigationService/);
  assert.match(app, /this\.coreNavigation\.navigationItems\(/);
  assert.match(app, /this\.coreNavigation\.sidebarNavigation\(/);
  assert.match(app, /this\.coreNavigation\.sectionForPath\(/);
  assert.match(app, /this\.coreNavigation\.routeForSection\(/);
  assert.doesNotMatch(app, /sectionRoutes|allSettingsSections/);
  assert.doesNotMatch(app, /const targetId = id === 'settings'/);
  assert.doesNotMatch(app, /expandedMenuId = .*startsWith\('settings-'\)/);
  assert.doesNotMatch(app, /expandedMenuId = .*\['notifications','messages','mail'\]/);
  assert.doesNotMatch(app, /this\.i18n\.t\('organization:company'\)/);
  assert.doesNotMatch(app, /this\.i18n\.t\('notifications:center'\)/);
  assert.doesNotMatch(app, /expandedMenuId|toggleNavigationMenu/);
  assert.doesNotMatch(app, /defaultSection\(/);
});

test('Core navigation composes active plugin entries and applies role visibility', () => {
  assert.match(coreNavigation, /this\.plugins\.navigation\(activePluginIds\)/);
  assert.match(coreNavigation, /child\.visibleRoles/);
  assert.match(coreNavigation, /child\.labelsByRole/);
  assert.match(coreNavigation, /this\.plugins\.navigation\(activePluginIds\)\.map/);
  assert.doesNotMatch(coreNavigation, /this\.plugins\.defaultSection\(/);
  assert.doesNotMatch(coreNavigation, /defaultSection\(/);
  assert.match(coreNavigation, /settingsItems\(role, isPlatformAdmin\)/);
  assert.match(coreNavigation, /CORE_SECTION_ROUTES/);
});

test('Template engine sidebar renders the shared Core navigation contract', () => {
  assert.match(sidebar, /BeeCoreNavigationModel/);
  assert.match(sidebar, /contracts\/navigation\.types/);
  assert.doesNotMatch(sidebar, /bee-core-navigation\.service/);
  assert.match(navigationTypes, /defaultChildId\?: string/);
  assert.match(sidebar, /@for \(group of navigation\.groups; track group\.id\)/);
  assert.match(sidebar, /@for \(child of item\.children; track child\.id\)/);
  assert.match(sidebar, /expandedMenuId === item\.id/);
  assert.match(sidebar, /navigateTo\(child\.id\)/);
  assert.match(sidebar, /this\.navigateRequested\.emit\(sectionId\)/);
  assert.match(sidebar, /@Input\(\) navigation: BeeCoreNavigationModel/);
  assert.match(sidebar, /navigation\.items/);
  assert.match(dashboard, /\[navigation\]="vm\.sidebarNavigation"/);
  assert.match(dashboard, /\[classes\]="vm\.nativeSidebarClasses"/);
  assert.match(app, /nativeSidebarClasses\(\): string/);
  assert.match(sidebar, /@Input\(\) classes = ''/);
  assert.match(sidebar, /\[ngClass\]="classes"/);
  assert.match(sidebar, /aria-label="Main navigation"/);
  assert.match(sidebar, /aria-controls/);
  assert.match(sidebar, /role="group"/);
  assert.match(sidebar, /aria-current/);
  assert.match(sidebar, /focus-visible:tw:outline/);
  assert.match(dashboard, /mobile-drawer-overlay/);
  assert.match(dashboard, /aria-expanded/);
  assert.match(sidebarConfig, /classes\?: string/);
  assert.match(coreNavigation, /sidebarNavigation\(/);
  assert.match(sidebar, /toggleItem\(item\)/);
  assert.match(sidebar, /syncExpandedMenuToActiveSection/);
  assert.match(sidebar, /item\.defaultChildId/);
  assert.match(sidebar, /@Input\(\) collapsed = false/);
  assert.match(sidebar, /floatingMenuId === item\.id/);
  assert.match(sidebar, /tw:absolute tw:left-\[calc\(100%_/);
  assert.match(sidebar, /document:keydown\.escape/);
  assert.ok(appTemplate.includes('[accessToken]="auth?.accessToken || \'\'"'));
  assert.match(nativeLayout, /overflow: visible/);
  assert.doesNotMatch(dashboard, /expandedMenuId|toggleRequested/);
});


test('Aura keeps click-to-flyout sidebar while Aura Unstyled selects hover-expand sidebar', () => {
  const aura = source('../src/app/templates/packages/aura/sidebar.config.ts');
  const auraUnstyled = source('../src/app/templates/packages/aura-unstyled/sidebar.config.ts');
  const hoverSidebar = source('../src/app/templates/engine/components/native-sidebar-hover-navigation.component.ts');
  const sidebarState = source('../src/app/templates/engine/services/native-sidebar-state.service.ts');
  const layout = source('../src/app/templates/engine/components/native-layout.component.ts');
  const layoutCss = source('../src/app/templates/engine/components/native-layout.component.css');
  assert.match(aura, /element: 'sidebar-navigation'/);
  assert.doesNotMatch(aura, /sidebar-hover-navigation/);
  assert.match(auraUnstyled, /element: 'sidebar-hover-navigation'/);
  assert.match(hoverSidebar, /onSidebarMouseEnter\(\)/);
  assert.match(hoverSidebar, /onSidebarMouseLeave\(\)/);
  assert.match(hoverSidebar, /setHoverExpanded\(true\)/);
  assert.match(hoverSidebar, /setHoverExpanded\(false\)/);
  assert.match(sidebarState, /hoverExpanded: boolean/);
  assert.match(sidebarState, /setHoverExpanded\(expanded: boolean\)/);
  assert.match(layout, /sidebarHoverExpanded = false/);
  assert.match(layout, /bee-native-layout--sidebar-hover-expanded/);
  assert.match(layoutCss, /bee-native-layout--sidebar-hover-expanded/);
  assert.ok(appTemplate.includes('[accessToken]="auth?.accessToken || \'\'"'));
  assert.match(app, /BeeNativeSidebarHoverNavigationComponent/);
});

 
test('Native light/dark mode toggle is engine-owned and enabled only in Aura Unstyled', () => {
  const aura = source('../src/app/templates/packages/aura/header.config.ts');
  const auraUnstyled = source('../src/app/templates/packages/aura-unstyled/header.config.ts');
  const registry = source('../src/app/templates/engine/native-element.registry.ts');
  const header = source('../src/app/templates/engine/components/native-user-header.component.ts');
  const toggle = source('../src/app/templates/engine/components/native-theme-mode-toggle.component.ts');
  const toggleCss = source('../src/app/templates/engine/components/native-theme-mode-toggle.component.css');
  const layoutCss = source('../src/app/templates/engine/components/native-layout.component.css');
  const templateEngine = source('../src/app/templates/template-engine.service.ts');

  assert.match(registry, /'theme-mode-toggle'/);
  assert.match(auraUnstyled, /'theme-mode-toggle': \{\}/);
  assert.doesNotMatch(aura, /theme-mode-toggle/);
  assert.match(header, /BeeNativeThemeModeToggleComponent/);
  assert.match(header, /get themeModeConfig\(\)/);
  assert.match(header, /@if \(themeModeConfig\)/);
  assert.match(toggle, /getMode\('dashboard'\)/);
  assert.match(toggle, /toggleMode\('dashboard'\)/);
  assert.match(toggle, /aria-label/);
  assert.match(toggleCss, /var\(--bee-surface/);
  assert.match(toggleCss, /var\(--bee-text/);
  assert.match(layoutCss, /data-bee-dashboard-template="aura-unstyled"\]\[data-bee-dashboard-mode="light"/);
  assert.match(layoutCss, /data-bee-dashboard-template="aura-unstyled"\]\[data-bee-dashboard-mode="dark"/);
  assert.match(templateEngine, /localStorage\.setItem\(this\.modeStorageKey\(target\), mode\)/);
  assert.match(templateEngine, /document\.documentElement\.dataset\['beeActiveMode'\]/);
});


test('Native notification bell and dropdown are engine-owned and enabled in Aura only', () => {
  const aura = source('../src/app/templates/packages/aura/header.config.ts');
  const auraUnstyled = source('../src/app/templates/packages/aura-unstyled/header.config.ts');
  const registry = source('../src/app/templates/engine/native-element.registry.ts');
  const header = source('../src/app/templates/engine/components/native-user-header.component.ts');
  const bell = source('../src/app/templates/engine/components/native-notification-bell.component.ts');
  const dropdown = source('../src/app/templates/engine/components/native-notification-dropdown.component.ts');
  const appTemplate = source('../src/app/app.component.html');

  assert.match(registry, /'notification-bell'/);
  assert.match(registry, /'notification-dropdown'/);
  assert.match(aura, /'notification-bell': \{\}/);
  assert.match(aura, /'notification-dropdown': \{\}/);
  assert.doesNotMatch(auraUnstyled, /notification-(bell|dropdown)/);
  assert.match(header, /BeeNativeNotificationBellComponent/);
  assert.match(header, /BeeNativeNotificationDropdownComponent/);
  assert.match(header, /get notificationBellConfig\(\)/);
  assert.match(header, /get notificationDropdownConfig\(\)/);
  assert.match(header, /notificationsOpen/);
  assert.match(header, /get notificationsEnabled\(\): boolean/);
  assert.match(header, /this\.templates\.getActive\('dashboard'\)\.id === 'aura'/);
  assert.doesNotMatch(header, /\\\\n\\s+get notificationsEnabled/);
  assert.match(header, /if \(this\.menuOpen\) this\.notificationsOpen = false/);
  assert.match(header, /if \(this\.notificationsOpen\) this\.menuOpen = false/);
  assert.match(bell, /<path d="M18 8a6 6 0 0 0-12 0/);
  assert.match(bell, /aria-expanded/);
  assert.match(dropdown, /@for \(notification of notifications/);
  assert.match(dropdown, /You're all caught up/);
  assert.match(dropdown, /markAllRead/);
  assert.ok(dropdown.includes("fetch('/api/notifications?limit=30'"));
  assert.match(dropdown, /unread-count/);
  assert.match(dropdown, /realtime-ticket/);
  assert.match(dropdown, /new WebSocket/);
  assert.match(dropdown, /read-all/);
  assert.ok(header.includes('[accessToken]="accessToken"'));
  assert.ok(header.includes('@Input() accessToken'));
  assert.ok(appTemplate.includes('[accessToken]="auth?.accessToken || \'\'"'));
  assert.match(dropdown, /unreadCountChange/);
  assert.match(dropdown, /document:keydown\.escape/);
  assert.match(dropdown, /ChangeDetectorRef/);
  assert.match(dropdown, /markForCheck\(\)/);
});
