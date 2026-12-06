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

 
test('Header native elements are selected by templates and resolved by the engine registry', () => {
  const aura = source('../src/app/templates/packages/aura/header.config.ts');
  const auraUnstyled = source('../src/app/templates/packages/aura-unstyled/header.config.ts');
  const registry = source('../src/app/templates/engine/native-element.registry.ts');
  const header = source('../src/app/templates/engine/components/native-user-header.component.ts');
  const outlet = source('../src/app/templates/engine/components/native-header-element-outlet.component.ts');
  const toggle = source('../src/app/templates/engine/components/native-theme-mode-toggle.component.ts');
  const templateEngine = source('../src/app/templates/template-engine.service.ts');

  assert.match(registry, /NATIVE_HEADER_SLOT_REGISTRY/);
  assert.match(registry, /'theme-mode-toggle':/);
  assert.match(auraUnstyled, /theme-mode-toggle/);
  assert.doesNotMatch(aura, /theme-mode-toggle/);
  assert.match(header, /BeeNativeHeaderElementOutletComponent/);
  assert.match(header, /headerSlots\(\)/);
  assert.doesNotMatch(header, /BeeNative(ThemeMode|HeaderFullscreen|UserAvatar|UserDropdown|Notification)/);
  assert.match(outlet, /nativeHeaderSlotDefinition\(this\.element\)/);
  assert.match(outlet, /this\.host\.createComponent\(definition\.component\)/);
  assert.match(toggle, /getMode\('dashboard'\)/);
  assert.match(toggle, /toggleMode\('dashboard'\)/);
  assert.match(templateEngine, /headerSlots\(\): BeeTemplateHeaderSlots/);
});

test('Aura notification bell and dropdown are independent registry-driven slots', () => {
  const aura = source('../src/app/templates/packages/aura/header.config.ts');
  const auraUnstyled = source('../src/app/templates/packages/aura-unstyled/header.config.ts');
  const registry = source('../src/app/templates/engine/native-element.registry.ts');
  const header = source('../src/app/templates/engine/components/native-user-header.component.ts');
  const bell = source('../src/app/templates/engine/components/native-notification-bell.component.ts');
  const dropdown = source('../src/app/templates/engine/components/native-notification-dropdown.component.ts');
  const outlet = source('../src/app/templates/engine/components/native-header-element-outlet.component.ts');
  const appTemplate = source('../src/app/app.component.html');

  assert.match(registry, /'notification-bell':/);
  assert.match(registry, /'notification-dropdown':/);
  assert.match(aura, /element: 'notification-bell', group: 'notifications'/);
  assert.match(aura, /element: 'notification-dropdown', group: 'notifications'/);
  assert.doesNotMatch(auraUnstyled, /notification-(bell|dropdown)/);
  assert.match(header, /BeeNativeHeaderElementOutletComponent/);
  assert.doesNotMatch(header, /BeeNativeNotification(Bell|Dropdown)Component/);
  assert.match(registry, /notificationSelected: 'notification-selected'/);
  assert.match(registry, /unreadCountChange: 'unread-count'/);
  assert.match(outlet, /this\.callbacks\.toggleGroup\(this\.group\)/);
  assert.match(bell, /aria-expanded/);
  assert.match(dropdown, /@for \(notification of notifications/);
  assert.match(dropdown, /You're all caught up/);
  assert.match(dropdown, /markAllRead/);
  assert.ok(dropdown.includes("fetch('/api/notifications?limit=30'"));
  assert.match(dropdown, /realtime-ticket/);
  assert.match(dropdown, /new WebSocket/);
  assert.match(dropdown, /read-all/);
  assert.ok(appTemplate.includes('[accessToken]="auth?.accessToken || \'\'"'));
  assert.match(dropdown, /ChangeDetectorRef/);
  assert.match(dropdown, /markForCheck\(\)/);
});

