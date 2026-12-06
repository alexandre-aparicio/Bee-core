import { Injectable } from '@angular/core';
import type { BeeTemplateManifest, BeeTemplateSelection, BeeTemplateTarget } from './template.types';
import { isNativeTemplateElement } from './engine/native-element.registry';
import { BUILT_IN_TEMPLATES, PACKAGE_TEMPLATES, BASE_TEMPLATE_IDS, HEADER_CONFIGS, SIDEBAR_CONFIGS } from './packages';
import type { BeeTemplateHeaderCompositionId, BeeTemplateHeaderElementConfig, BeeTemplateHeaderSlots } from './engine/header-config.types';
import type { BeeTemplateSidebarConfig } from './engine/sidebar-config.types';

const STORAGE_KEY = 'bee-template-selection';
const DEFAULT_SELECTION: BeeTemplateSelection = { public: 'aurora', dashboard: 'midnight' };
export type BeeThemeMode = 'light' | 'dark';
const THEME_MODE_KEY = 'bee-template-mode';


@Injectable({ providedIn: 'root' })
export class BeeTemplateEngine {
  private readonly registry = new Map<string, BeeTemplateManifest>();
  private selection: BeeTemplateSelection = this.readSelection();
  private installedTemplateIds = new Set<string>(BASE_TEMPLATE_IDS);
  private previewSnapshot?: { selection: BeeTemplateSelection };
  private selectionRevision = 0;
  private stream?: EventSource;
  private reconnecting = false;
  private accessToken: string | null = null;
  private userRoles: string[] = [];
  private platformRole: string | null = null;
  private tenantScope: string | null = null;

  constructor() {
    for (const manifest of [...BUILT_IN_TEMPLATES, ...PACKAGE_TEMPLATES]) this.register(manifest);
    if (!this.registry.has(this.selection.public) || this.registry.get(this.selection.public)?.target !== 'public' || !this.installedTemplateIds.has(this.selection.public)) this.selection.public = DEFAULT_SELECTION.public;
    if (!this.registry.has(this.selection.dashboard) || this.registry.get(this.selection.dashboard)?.target !== 'dashboard' || !this.installedTemplateIds.has(this.selection.dashboard)) this.selection.dashboard = DEFAULT_SELECTION.dashboard;
    this.apply();
    if (this.authToken()) void this.restoreRemoteSelection();
    else void this.restorePublicTenant();
  }

  list(target?: BeeTemplateTarget): BeeTemplateManifest[] {
    return [...this.registry.values()].filter(item => this.installedTemplateIds.has(item.id) && (!target || item.target === target));
  }

  get hasAuthenticatedSession(): boolean { return this.authToken() !== null; }

  get canManageTemplates(): boolean { return this.userRoles.includes('admin') || this.platformRole === 'superadmin'; }

  setAuthSession(session: { accessToken?: string; tenantId?: string; user?: { roles?: string[]; platformRole?: string; tenantId?: string } } | null): void {
    this.accessToken = typeof session?.accessToken === 'string' ? session.accessToken : null;
    this.userRoles = Array.isArray(session?.user?.roles) ? session.user.roles : [];
    this.platformRole = session?.user?.platformRole ?? null;
    this.tenantScope = session?.user?.tenantId || session?.tenantId || null;
    if (this.accessToken) void this.restoreRemoteSelection();
    else {
      this.stream?.close();
      this.stream = undefined;
      void this.restorePublicTenant();
    }
  }

  catalog(target?: BeeTemplateTarget): BeeTemplateManifest[] {
    return PACKAGE_TEMPLATES.filter(item => !target || item.target === target);
  }

  isInstalled(templateId: string): boolean { return this.installedTemplateIds.has(templateId); }

  get hasPendingPreview(): boolean { return this.previewSnapshot !== undefined; }

  preview(target: BeeTemplateTarget, templateId: string): void {
    if (!this.canManageTemplates) return;
    const manifest = this.registry.get(templateId);
    if (!manifest || manifest.target !== target || !this.installedTemplateIds.has(templateId)) throw new Error('Template is not installed for this surface');
    if (!this.previewSnapshot) this.previewSnapshot = { selection: { ...this.selection } };
    this.selection = { ...this.selection, [target]: templateId };
    this.selectionRevision++;
    this.apply();
    setTimeout(() => this.apply(), 0);
  }

  commitPreview(): void {
    if (!this.previewSnapshot) return;
    this.previewSnapshot = undefined;
    this.selectionRevision++;
    this.persist();
    void this.persistRemoteSelection();
  }

  cancelPreview(): void {
    if (!this.previewSnapshot) return;
    const snapshot = this.previewSnapshot;
    this.previewSnapshot = undefined;
    this.selection = { ...snapshot.selection };
    this.persist();
    this.apply();
    setTimeout(() => this.apply(), 0);
  }

  getSelection(): BeeTemplateSelection {
    return { ...this.selection };
  }

  getCommittedSelection(): BeeTemplateSelection {
    return { ...(this.previewSnapshot?.selection ?? this.selection) };
  }

  sidebarElementConfig(): BeeTemplateSidebarConfig | undefined {
    return SIDEBAR_CONFIGS[this.getActive('dashboard').id];
  }

  sidebarElementId(): BeeTemplateSidebarConfig['element'] | null {
    return this.sidebarElementConfig()?.element ?? null;
  }

  headerComposition(): BeeTemplateHeaderCompositionId {
    return HEADER_CONFIGS[this.getActive('dashboard').id]?.composition ?? 'header-sidebar-toggle';
  }

  headerElementConfig(elementId: string): BeeTemplateHeaderElementConfig | undefined {
    if (!isNativeTemplateElement(elementId)) return undefined;
    return HEADER_CONFIGS[this.getActive('dashboard').id]?.elements?.[elementId];
  }

  headerSlots(): BeeTemplateHeaderSlots {
    const config = HEADER_CONFIGS[this.getActive('dashboard').id];
    if (config?.slots) return config.slots;
    const elements = config?.elements ?? {};
    const groups: BeeTemplateHeaderSlots['right'] = [];
    for (const [element, elementConfig] of Object.entries(elements)) {
      if (!elementConfig) continue;
      const group = element.startsWith('user-') ? 'user-menu'
        : element.startsWith('notification-') ? 'notifications'
        : element;
      let slot = groups.find(item => item.id === group);
      if (!slot) { slot = { id: group, elements: [] }; groups.push(slot); }
      slot.elements.push({ element: element as import('./engine/native-element.registry').BeeNativeTemplateElementId, group, config: elementConfig });
    }
    return { right: groups };
  }

  getActive(target: BeeTemplateTarget): BeeTemplateManifest {
    const active = this.registry.get(this.selection[target]);
    return active?.target === target ? active : this.list(target)[0];
  }

  register(manifest: BeeTemplateManifest): void {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(manifest.id)) throw new Error('Invalid template id');
    if (!manifest.name.trim() || !manifest.version.trim() || !manifest.layout.trim()) throw new Error('Template manifest is incomplete');
    const existing = this.registry.get(manifest.id);
    if (existing) {
      if (existing.builtIn || existing.target !== manifest.target) throw new Error(`Template '${manifest.id}' is already registered`);
    }
    this.registry.set(manifest.id, { ...manifest, slots: [...manifest.slots] });
  }

  activate(target: BeeTemplateTarget, templateId: string): void {
    if (this.hasAuthenticatedSession && !this.canManageTemplates) return;
    const manifest = this.registry.get(templateId);
    if (!manifest || manifest.target !== target || !this.installedTemplateIds.has(templateId)) throw new Error('Template is not installed for this surface');
    this.selection = { ...this.selection, [target]: templateId };
    this.selectionRevision++;
    this.persist();
    this.apply();
    setTimeout(() => this.apply(), 0);
    void this.persistRemoteSelection();
  }

  async installTemplate(templateId: string): Promise<boolean> {
    const token = this.authToken();
    if (!token || !this.canManageTemplates || typeof fetch === 'undefined' || !PACKAGE_TEMPLATES.some(item => item.id === templateId)) return false;
    const response = await fetch('/api/templates/install', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ templateId }) });
    if (!response.ok) return false;
    const payload = await response.json() as { installedTemplates?: string[] };
    this.setInstalledTemplates(payload.installedTemplates);
    return true;
  }

  async uninstallTemplate(templateId: string): Promise<boolean> {
    const token = this.authToken();
    if (!token || !this.canManageTemplates || typeof fetch === 'undefined' || !PACKAGE_TEMPLATES.some(item => item.id === templateId)) return false;
    const response = await fetch(`/api/templates/install/${encodeURIComponent(templateId)}`, { method: 'DELETE', headers: { authorization: `Bearer ${token}` } });
    if (!response.ok) return false;
    const payload = await response.json() as { installedTemplates?: string[] };
    this.setInstalledTemplates(payload.installedTemplates);
    return true;
  }

  private setInstalledTemplates(ids?: string[]): void {
    if (!Array.isArray(ids)) return;
    this.installedTemplateIds = new Set([...BASE_TEMPLATE_IDS, ...ids.filter(id => this.registry.has(id))]);
    for (const target of ['public', 'dashboard'] as const) {
      if (!this.installedTemplateIds.has(this.selection[target])) this.selection[target] = target === 'public' ? 'aurora' : 'midnight';
    }
    if (!this.previewSnapshot) this.persist();
    this.apply();
  }

  uninstall(templateId: string): void {
    const manifest = this.registry.get(templateId);
    if (!manifest) return;
    if (manifest.builtIn) throw new Error('Built-in templates cannot be removed');
    if (this.selection.public === templateId || this.selection.dashboard === templateId) throw new Error('Deactivate a template before removing it');
    this.registry.delete(templateId);
    this.installedTemplateIds.delete(templateId);
  }


  private storageKey(): string {
    const scope = this.tenantScope || (typeof window !== 'undefined' ? `host-${window.location.hostname}` : 'anonymous');
    return `${STORAGE_KEY}:${scope}`;
  }

  private authToken(): string | null { return this.accessToken; }

  private async restorePublicTenant(): Promise<void> {
    if (typeof fetch === 'undefined') return;
    try {
      const response = await fetch('/api/templates/public');
      if (!response.ok) return;
      const payload = await response.json() as { selection?: Partial<BeeTemplateSelection>; installedTemplates?: string[] };
      this.setInstalledTemplates(payload.installedTemplates);
      if (payload.selection?.public && this.registry.get(payload.selection.public)?.target === 'public' && this.installedTemplateIds.has(payload.selection.public)) this.selection.public = payload.selection.public;
      if (payload.selection?.dashboard && this.registry.get(payload.selection.dashboard)?.target === 'dashboard' && this.installedTemplateIds.has(payload.selection.dashboard)) this.selection.dashboard = payload.selection.dashboard;
      this.apply();
      setTimeout(() => this.apply(), 0);
      await this.connectPublicEvents();
    } catch { /* The built-in public template is the offline fallback. */ }
  }

  async refreshForActiveCompany(): Promise<void> {
    this.stream?.close();
    this.stream = undefined;
    this.selectionRevision++;
    await this.restoreRemoteSelection();
  }

  private async restoreRemoteSelection(): Promise<void> {
    const token = this.authToken();
    if (!token || typeof fetch === 'undefined') return;
    const revision = this.selectionRevision;
    try {
      const response = await fetch('/api/templates/preferences', { headers: { authorization: `Bearer ${token}` } });
      if (!response.ok || revision !== this.selectionRevision) return;
      const payload = await response.json() as { selection?: Partial<BeeTemplateSelection>; installedTemplates?: string[] };
      this.setInstalledTemplates(payload.installedTemplates);
      const remote = payload.selection;
      if (!remote) return;
      const publicId = remote.public;
      const dashboardId = remote.dashboard;
      if (publicId && this.registry.get(publicId)?.target === 'public' && this.installedTemplateIds.has(publicId)) this.selection.public = publicId;
      if (dashboardId && this.registry.get(dashboardId)?.target === 'dashboard' && this.installedTemplateIds.has(dashboardId)) this.selection.dashboard = dashboardId;
      this.persist();
      this.apply();
      setTimeout(() => this.apply(), 0);
      await this.connectRemoteEvents();
    } catch {
      // Local selection remains the offline fallback.
    }
  }

  private themeHost(target: BeeTemplateTarget): HTMLElement | null {
    if (typeof document === 'undefined') return null;
    const templateId = this.selection[target];
    return document.querySelector<HTMLElement>(`.bee-template-package-host--${templateId}`);
  }

  private async connectRemoteEvents(): Promise<void> {
    const token = this.authToken();
    if (!token || typeof fetch === 'undefined' || typeof EventSource === 'undefined' || this.stream) return;
    try {
      const response = await fetch('/api/templates/stream-ticket', { method: 'POST', headers: { authorization: `Bearer ${token}` } });
      if (!response.ok) return;
      const payload = await response.json() as { ticket?: string };
      if (payload.ticket) this.openEventStream(payload.ticket);
    } catch { /* SSE is an enhancement; local UI remains usable. */ }
  }

  private async connectPublicEvents(): Promise<void> {
    if (typeof fetch === 'undefined' || typeof EventSource === 'undefined' || this.stream) return;
    try {
      const response = await fetch('/api/templates/public-stream-ticket', { method: 'POST' });
      if (!response.ok) return;
      const payload = await response.json() as { ticket?: string };
      if (payload.ticket) this.openEventStream(payload.ticket);
    } catch { /* Public theme updates can be loaded again on navigation. */ }
  }

  private openEventStream(ticket: string): void {
    this.stream = new EventSource(`/api/templates/events?ticket=${encodeURIComponent(ticket)}`);
    this.stream.addEventListener('template-update', (event: MessageEvent) => {
      try {
        const update = JSON.parse(event.data) as { type?: string; selection?: Partial<BeeTemplateSelection>; installedTemplates?: string[] };
        if (update.installedTemplates && this.previewSnapshot) this.cancelPreview();
        if (update.selection && this.previewSnapshot) this.cancelPreview();
        if (update.installedTemplates) this.setInstalledTemplates(update.installedTemplates);
        if (update.selection) {
          if (this.registry.get(update.selection.public || '')?.target === 'public' && this.installedTemplateIds.has(update.selection.public!)) this.selection.public = update.selection.public!;
          if (this.registry.get(update.selection.dashboard || '')?.target === 'dashboard' && this.installedTemplateIds.has(update.selection.dashboard!)) this.selection.dashboard = update.selection.dashboard!;
          this.persist(); this.apply();
        }
      } catch { /* Ignore malformed server events. */ }
    });
    this.stream.onerror = () => {
      this.stream?.close();
      this.stream = undefined;
      if (this.reconnecting) return;
      this.reconnecting = true;
      setTimeout(() => {
        this.reconnecting = false;
        if (this.authToken()) void this.connectRemoteEvents();
        else void this.connectPublicEvents();
      }, 3000);
    };
  }

  private async persistRemoteSelection(): Promise<void> {
    const token = this.authToken();
    if (!token || !this.canManageTemplates || typeof fetch === 'undefined') return;
    try {
      await fetch('/api/templates/preferences', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify(this.selection)
      });
    } catch {
      // Keep the local selection; the next successful activation can sync it.
    }
  }

  private modeStorageKey(target: BeeTemplateTarget): string {
    const scope = target === 'public'
      ? (typeof window !== 'undefined' ? `host-${window.location.hostname}` : 'public')
      : this.storageKey().replace(STORAGE_KEY, '');
    return `${THEME_MODE_KEY}:${target}:${this.selection[target]}:${scope}`;
  }

  getMode(target: BeeTemplateTarget): BeeThemeMode {
    if (typeof localStorage === 'undefined') return 'dark';
    const saved = localStorage.getItem(this.modeStorageKey(target));
    if (saved === 'light' || saved === 'dark') return saved;
    const manifest = this.registry.get(this.selection[target]);
    if (manifest?.defaultMode) return manifest.defaultMode;
    return ['editorial', 'studio', 'paper'].includes(this.selection[target]) ? 'light' : 'dark';
  }

  setMode(target: BeeTemplateTarget, mode: BeeThemeMode): void {
    if (mode !== 'light' && mode !== 'dark') return;
    const supportedModes = this.registry.get(this.selection[target])?.appearanceModes;
    if (supportedModes?.length && !supportedModes.includes(mode)) return;
    if (typeof localStorage !== 'undefined') localStorage.setItem(this.modeStorageKey(target), mode);
    this.apply();
  }

  toggleMode(target: BeeTemplateTarget): void {
    this.setMode(target, this.getMode(target) === 'dark' ? 'light' : 'dark');
  }

  syncActiveSurface(): void {
    this.apply();
  }

  private apply(): void {
    if (typeof document === 'undefined') return;
    document.body.dataset['beePublicTemplate'] = this.selection.public;
    document.body.dataset['beeDashboardTemplate'] = this.selection.dashboard;
    document.body.dataset['beePublicMode'] = this.getMode('public');
    document.body.dataset['beeDashboardMode'] = this.getMode('dashboard');
    const pathname = window.location.pathname;
    const isDashboardSurface = pathname === '/dashboard/profile' || pathname === '/dashboard' || pathname.startsWith('/dashboard/')
      || ['/login', '/register', '/forgot', '/invite/accept'].includes(pathname);
    const activeTarget: BeeTemplateTarget = isDashboardSurface ? 'dashboard' : 'public';
    document.documentElement.dataset['beeActiveTemplate'] = this.selection[activeTarget];
    document.documentElement.dataset['beeActiveMode'] = this.getMode(activeTarget);
    const publicHost = this.themeHost('public');
    const dashboardHost = this.themeHost('dashboard');
    if (publicHost) {
      publicHost.dataset['beeTemplate'] = this.selection.public;
      publicHost.dataset['beePublicMode'] = this.getMode('public');
    }
    if (dashboardHost) {
      dashboardHost.dataset['beeTemplate'] = this.selection.dashboard;
      dashboardHost.dataset['beeDashboardMode'] = this.getMode('dashboard');
    }
  }

  private readSelection(): BeeTemplateSelection {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_SELECTION };
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey()) || '{}') as Partial<BeeTemplateSelection>;
      return {
        public: typeof saved.public === 'string' ? saved.public : DEFAULT_SELECTION.public,
        dashboard: typeof saved.dashboard === 'string' ? saved.dashboard : DEFAULT_SELECTION.dashboard
      };
    } catch {
      return { ...DEFAULT_SELECTION };
    }
  }

  private persist(): void {
    if (typeof localStorage !== 'undefined') localStorage.setItem(this.storageKey(), JSON.stringify(this.selection));
  }
}
