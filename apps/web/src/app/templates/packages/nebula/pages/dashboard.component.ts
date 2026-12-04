import { ChangeDetectionStrategy, Component, ElementRef, HostListener, Input, OnInit } from '@angular/core';
import type { AppComponent } from '../../../../app.component';
import { FormsModule } from '@angular/forms';
import { BeeNebulaSidebarComponent } from '../components/sidebar/sidebar.component';
import { BeeProfileBaseComponent } from '../../../core/profile/profile-base.component';
import { BeeProfileService, type BeeAccountIdentity, type BeeAccountProfile } from '../../../../profile/profile.service';

type NebulaNotification = {
  id: string;
  title: string;
  message: string;
  category: string;
  priority: string;
  readAt: string | Date | null;
  createdAt: string | Date;
  action?: { label: string; route: string };
};

@Component({
  selector: 'bee-template-nebula-page',
  standalone: true,
  imports: [FormsModule, BeeNebulaSidebarComponent, BeeProfileBaseComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: [
    '../components/user-dropdown/dropdowns.css',
    '../components/user-dropdown/notifications.css',
    '../components/user-dropdown/profile.css'
  ],
  template: `
    <div class="nebula-app-shell tw:min-h-screen tw:bg-white tw:text-slate-700">
      <nebula-sidebar [vm]="vm" [collapsed]="sidebarCollapsed"></nebula-sidebar>
      <div class="nebula-main-shell">
      <header class="nebula-header tw:flex tw:h-[74px] tw:items-center tw:justify-between tw:border-b tw:border-blue-600 tw:bg-blue-700 tw:px-4 tw:text-white">
        <div class="nebula-header-leading">
          <button type="button" class="nebula-header-icon nebula-focus" aria-label="Collapse or expand navigation" [attr.aria-expanded]="!sidebarCollapsed" (click)="toggleSidebar()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
          <button type="button" class="nebula-header-icon nebula-focus" aria-label="Search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="7.2"/><path d="m16.2 16.2 4.3 4.3"/></svg></button>
        </div>
        <div class="nebula-header-tools tw:flex tw:items-center tw:gap-7">
          <div class="nebula-notifications-dropdown">
            <button type="button" class="nebula-header-icon nebula-focus" aria-label="Notifications" [attr.aria-expanded]="notificationsOpen" aria-haspopup="dialog" (click)="toggleNotifications()">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>
              @if (unreadCount > 0) { <i></i> }
            </button>
            @if (notificationsOpen) {
              <button type="button" class="nebula-notifications-backdrop" aria-label="Close notifications" (click)="closeNotifications()"></button>
              <section class="nebula-notifications-panel nebula-menu" role="dialog" aria-modal="true" aria-label="Notifications">
                <header class="nebula-notifications-heading nebula-divider">
                  <div class="nebula-notifications-date"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/></svg><h2>{{ notificationsDate }}</h2></div>
                  <button type="button" class="nebula-icon-button nebula-notifications-close nebula-focus" aria-label="Close notifications" (click)="closeNotifications()">×</button>
                </header>
                <label class="nebula-notifications-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="7.2"/><path d="m16.2 16.2 4.3 4.3"/></svg><input type="search" placeholder="Search notifications..." [(ngModel)]="notificationSearch" [ngModelOptions]="{standalone:true}"></label>
                <div class="nebula-notifications-subheading"><h3>Notifications</h3><button type="button" class="nebula-icon-button nebula-notifications-mark nebula-focus" aria-label="Mark all notifications as read" title="Mark all as read" [disabled]="unreadCount===0" (click)="markAllNotifications()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5 12 14l9-6.5"/><rect x="3" y="5" width="18" height="14" rx="2"/></svg></button></div>
                <div class="nebula-notifications-list nebula-scrollbar">
                  @if (notificationsLoading) {
                    <p class="nebula-notifications-state">Loading notifications…</p>
                  } @else if (notificationsError) {
                    <p class="nebula-notifications-state nebula-notifications-error">{{ notificationsError }}</p>
                    <button type="button" class="nebula-notifications-retry" (click)="loadNotifications()">Try again</button>
                  } @else if (notifications.length === 0) {
                    <p class="nebula-notifications-state">{{ notificationSearch ? 'No notifications match your search.' : "You're all caught up." }}</p>
                  } @else {
                    @for (item of filteredNotifications; track item.id) {
                      <button type="button" class="nebula-notification-item nebula-focus" [class.nebula-notification-unread]="!item.readAt" (click)="openNotification(item)">
                        <span class="nebula-notification-icon" [class.nebula-notification-icon--security]="item.category==='security'" [class.nebula-notification-icon--calendar]="item.category==='calendar' || item.category==='time-tracking'">
                          @if (item.category==='calendar' || item.category==='time-tracking') {
                            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="6" width="16" height="15" rx="2"/><path d="M8 3v6M16 3v6M4 11h16"/></svg>
                          } @else if (item.category==='security') {
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 6v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/></svg>
                          } @else {
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>
                          }
                        </span>
                        <span class="nebula-notification-copy">
                          <span class="nebula-notification-title">{{ item.title }}</span>
                          <span class="nebula-notification-message">{{ item.message }}</span>
                          <time>{{ notificationTime(item.createdAt) }}</time>
                        </span>
                        @if (!item.readAt) { <span class="nebula-notification-unread-dot" aria-label="Unread"></span> }
                      </button>
                    }
                  }
                </div>
                <footer class="nebula-notifications-footer nebula-divider">
                  <button type="button" class="nebula-focus" (click)="viewAllActivity()">View All Activity</button>
                </footer>
              </section>
            }
          </div>
          <div class="nebula-user-dropdown">
            <button type="button" class="nebula-user-trigger nebula-focus tw:flex tw:items-center tw:gap-3" aria-label="Open user menu" [attr.aria-expanded]="menuOpen" aria-haspopup="menu" (click)="toggleMenu()">
              @if (avatarUrl) { <img [src]="avatarUrl" [alt]="userName" class="nebula-avatar tw:h-10 tw:w-10"> }
              @else { <span class="nebula-avatar-fallback tw:h-10 tw:w-10 tw:text-sm">{{ avatarInitials }}</span> }
              <span class="nebula-trigger-name tw:flex tw:flex-col tw:items-start tw:leading-tight"><span class="tw:text-sm">{{ roleLabel }}</span><strong class="tw:text-base">{{ userName }}</strong></span>
            </button>
            @if (menuOpen) {
              <div class="nebula-user-panel nebula-menu" role="menu">
                <div class="nebula-user-identity nebula-divider">
                  @if (avatarUrl) { <img [src]="avatarUrl" [alt]="userName" class="nebula-avatar tw:h-[50px] tw:w-[50px]"> }
                  @else { <span class="nebula-avatar-fallback tw:h-[50px] tw:w-[50px] tw:text-base">{{ avatarInitials }}</span> }
                  <div class="tw:min-w-0 tw:flex-1"><p class="nebula-identity-name">{{ userName }}</p><p class="nebula-identity-email">{{ vm.signedEmail }}</p></div>
                </div>
                <nav class="nebula-user-actions" aria-label="User menu">
                  <button type="button" role="menuitem" class="nebula-menu-item nebula-user-action" (click)="openProfile()"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1a7 7 0 0 1 14 0v1Z"/></svg><span>Profile</span></button>
                  <button type="button" role="menuitem" class="nebula-menu-item nebula-user-action" (click)="openAccountSettings()"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="white"/><circle cx="15" cy="12" r="2" fill="white"/><circle cx="11" cy="18" r="2" fill="white"/></svg><span>Account Setting</span></button>
                  <button type="button" role="menuitem" class="nebula-menu-item nebula-user-action" (click)="openActivity()"><svg viewBox="0 0 24 24"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg><span>Activity Log</span></button>
                </nav>
                <div class="nebula-user-footer"><button type="button" role="menuitem" class="nebula-menu-item nebula-user-action" (click)="signOut()"><svg viewBox="0 0 24 24"><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></svg><span>Sign Out</span></button></div>
              </div>
            }
          </div>
        </div>
      </header>
      @if (currentPage === 'profile') {
        <bee-profile-base>
          <div profile-heading class="nebula-page-heading">
            <div class="nebula-page-heading-top">
              <div class="nebula-page-title">
                <h1>Profile</h1>
                <p>Manage your personal profile information.</p>
              </div>
              <nav class="nebula-breadcrumb" aria-label="Breadcrumb">
                <span>Pages</span>
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>
                <span>Dashboard</span>
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>
                <strong aria-current="page">Profile</strong>
              </nav>
            </div>
          </div>
          <div profile-content>
          @if (profileLoading) {
            <div class="nebula-empty-state">Loading profile…</div>
          } @else if (profileData) {
            @if (profileError) { <p class="nebula-feedback nebula-feedback--error" role="alert">{{ profileError }}</p> }
            @if (profileSuccess) { <p class="nebula-feedback nebula-feedback--success" role="status">{{ profileSuccess }}</p> }
            <div class="nebula-grid nebula-grid--two">
              <section class="nebula-card nebula-card--padded">
                <div class="nebula-card-header"><div><h2>Personal information</h2><p>Your name and public identity details.</p></div></div>
                <form (ngSubmit)="saveProfile($event)">
                  <div class="nebula-form-grid">
                    <label class="nebula-field">Legal first name
                      <input name="legalFirstName" [(ngModel)]="profileLegalFirstName" [ngModelOptions]="{standalone:true}" autocomplete="given-name">
                    </label>
                    <label class="nebula-field">Legal last name
                      <input name="legalLastName" [(ngModel)]="profileLegalLastName" [ngModelOptions]="{standalone:true}" autocomplete="family-name">
                    </label>
                    <label class="nebula-field nebula-form-grid__wide">Preferred name
                      <input name="preferredName" [(ngModel)]="profilePreferredName" [ngModelOptions]="{standalone:true}" autocomplete="nickname">
                      <small class="nebula-field-hint">This name is used across Bee Nebula when available.</small>
                    </label>
                  </div>
                  <div class="nebula-form-actions"><button type="submit" class="nebula-button" [disabled]="profileSaving">{{ profileSaving ? 'Saving…' : 'Save changes' }}</button></div>
                </form>
              </section>
              <section class="nebula-card nebula-card--padded">
                <div class="nebula-card-header"><div><h2>Access account</h2><p>Information associated with your sign-in account.</p></div></div>
                <div class="nebula-data-list">
                  <div><span>Email address</span><strong>{{ profileData.account?.email || vm.signedEmail }}</strong></div>
                  <div><span>Account status</span><strong>{{ profileData.account?.status || 'Not available' }}</strong></div>
                  <div><span>Member since</span><strong>{{ profileCreatedAt }}</strong></div>
                </div>
              </section>
              <section class="nebula-card nebula-card--padded">
                <div class="nebula-card-header"><div><h2>Current workspace</h2><p>Your active workspace and assigned access level.</p></div></div>
                <div class="nebula-profile-workspace">
                  <span>{{ workspaceInitial }}</span>
                  <div><strong>{{ vm.activeCompanyName || 'No active workspace' }}</strong><small>{{ roleLabel }}</small></div>
                </div>
                <p class="nebula-note">Workspace roles and permissions are managed by your workspace administrator.</p>
              </section>
            </div>
          } @else {
            <div class="nebula-empty-state">Profile information is unavailable.</div>
          }
          </div>
        </bee-profile-base>
      } @else if (currentPage === 'account-settings') {
        <main class="nebula-page-content">
          <div class="nebula-page-heading">
            <div class="nebula-page-heading-top">
              <div class="nebula-page-title">
                <h1>Account Settings</h1>
                <p>Manage your account preferences and security.</p>
              </div>
            </div>
          </div>
          <div class="nebula-grid">
            <section class="nebula-card nebula-card--padded">
              <div class="nebula-card-header"><div><h2>Account information</h2></div></div>
              <div class="nebula-data-list">
                <div><span>Account name</span><strong>{{ userName }}</strong></div>
                <div><span>Email address</span><strong>{{ vm.signedEmail }}</strong></div>
              </div>
            </section>
            <section class="nebula-card nebula-card--padded">
              <div class="nebula-card-header"><div><h2>Security</h2></div></div>
              <p class="nebula-muted">Account security settings will be available here.</p>
            </section>
          </div>
        </main>
      } @else if (currentPage === 'activity') {
        <main class="nebula-page-content">
          <div class="nebula-page-heading">
            <div class="nebula-page-heading-top">
              <div class="nebula-page-title">
                <h1>Activity Log</h1>
                <p>Review your recent account activity.</p>
              </div>
            </div>
          </div>
          <section class="nebula-card nebula-card--padded">
            <p class="nebula-muted">Your activity history will appear here when available.</p>
          </section>
        </main>
      }
      </div>
    </div>
  `
})
export class BeeNebulaPageComponent implements OnInit {
  @Input({ required: true }) vm!: AppComponent;
  menuOpen = false;
  sidebarCollapsed = false;
  notificationsOpen = false;
  notifications: NebulaNotification[] = [];
  notificationSearch = '';
  unreadCount = 0;
  notificationsLoading = false;
  notificationsError = '';
  accountIdentity: BeeAccountIdentity | null = null;
  profileData: BeeAccountProfile | null = null;
  profileLegalFirstName = '';
  profileLegalLastName = '';
  profilePreferredName = '';
  profileLoading = false;
  profileSaving = false;
  profileError = '';
  profileSuccess = '';
  private profileRequestToken = '';
  private identityRequestToken = '';

  constructor(private readonly element: ElementRef<HTMLElement>, private readonly profileService: BeeProfileService) {}

  toggleSidebar(): void { this.sidebarCollapsed = !this.sidebarCollapsed; }

  ngOnInit(): void {
    void this.loadAccountIdentity();
    void this.refreshUnreadCount();
  }

  private async refreshUnreadCount(): Promise<void> {
    const token = this.vm?.auth?.accessToken || '';
    if (!token) return;
    try {
      const response = await fetch('/api/notifications/unread-count', { headers: { authorization: 'Bearer ' + token } });
      if (!response.ok) return;
      const result = await response.json();
      this.unreadCount = Number(result.count) || 0;
    } catch { /* Notification badge is non-critical to the dashboard. */ }
  }

  async loadNotifications(): Promise<void> {
    const token = this.vm?.auth?.accessToken || '';
    if (!token) return;
    this.notificationsLoading = true;
    this.notificationsError = '';
    try {
      const [listResponse, countResponse] = await Promise.all([
        fetch('/api/notifications?limit=30', { cache: 'no-store', headers: { authorization: 'Bearer ' + token } }),
        fetch('/api/notifications/unread-count', { cache: 'no-store', headers: { authorization: 'Bearer ' + token } })
      ]);
      if (!listResponse.ok || !countResponse.ok) throw new Error('Notifications are unavailable');
      const list = await listResponse.json();
      const count = await countResponse.json();
      this.notifications = Array.isArray(list.notifications) ? list.notifications : [];
      this.unreadCount = Number(count.count) || 0;
    } catch {
      this.notificationsError = 'Unable to load notifications. Please try again.';
    } finally {
      this.notificationsLoading = false;
    }
  }

  get notificationsDate(): string {
    return new Intl.DateTimeFormat(undefined, { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date());
  }

  get filteredNotifications(): NebulaNotification[] {
    const query = this.notificationSearch.trim().toLocaleLowerCase();
    if (!query) return this.notifications;
    return this.notifications.filter(item => [item.title, item.message, item.category].some(value => value.toLocaleLowerCase().includes(query)));
  }

  toggleNotifications(): void {
    this.menuOpen = false;
    this.notificationsOpen = !this.notificationsOpen;
    if (this.notificationsOpen) {
      this.notificationSearch = '';
      void this.loadNotifications();
    }
  }

  closeNotifications(): void { this.notificationsOpen = false; }

  async markAllNotifications(): Promise<void> {
    const token = this.vm?.auth?.accessToken || '';
    if (!token || this.unreadCount === 0) return;
    try {
      const response = await fetch('/api/notifications/read-all', { method: 'PATCH', headers: { authorization: 'Bearer ' + token } });
      if (!response.ok) throw new Error('Could not mark notifications as read');
      const now = new Date().toISOString();
      this.notifications = this.notifications.map(item => ({ ...item, readAt: item.readAt || now }));
      this.unreadCount = 0;
    } catch {
      this.notificationsError = 'Could not mark notifications as read.';
    }
  }

  async openNotification(item: NebulaNotification): Promise<void> {
    const token = this.vm?.auth?.accessToken || '';
    if (!item.readAt && token) {
      try {
        const response = await fetch('/api/notifications/' + encodeURIComponent(item.id) + '/read', { method: 'PATCH', headers: { authorization: 'Bearer ' + token } });
        if (response.ok) this.unreadCount = Math.max(0, this.unreadCount - 1);
      } catch { /* Opening the notification must not be blocked by read tracking. */ }
    }
    this.notificationsOpen = false;
    if (item.action?.route) window.location.assign(item.action.route);
  }

  notificationTime(value: string | Date): string {
    const timestamp = new Date(value).getTime();
    if (!Number.isFinite(timestamp)) return '';
    const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return minutes + (minutes === 1 ? ' minute ago' : ' minutes ago');
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + (hours === 1 ? ' hour ago' : ' hours ago');
    const days = Math.floor(hours / 24);
    return days + (days === 1 ? ' day ago' : ' days ago');
  }

  viewAllActivity(): void {
    this.notificationsOpen = false;
    this.vm.navigateSection('activity');
  }

  private async loadProfile(): Promise<void> {
    const token = this.vm?.auth?.accessToken || '';
    if (!token || (token === this.profileRequestToken && (this.profileData || this.profileLoading))) return;
    this.profileRequestToken = token;
    this.profileLoading = true;
    this.profileError = '';
    this.profileSuccess = '';
    try {
      const result = await this.profileService.load(token);
      if (this.vm?.auth?.accessToken !== token) return;
      this.profileData = result;
      this.accountIdentity = result.identity || null;
      this.profileLegalFirstName = result.identity?.person?.legalFirstName || '';
      this.profileLegalLastName = result.identity?.person?.legalLastName || '';
      this.profilePreferredName = result.identity?.person?.preferredName || '';
    } catch (error) {
      this.profileError = error instanceof Error ? error.message : 'Unable to load your profile.';
    } finally {
      this.profileLoading = false;
    }
  }

  async saveProfile(event: Event): Promise<void> {
    event.preventDefault();
    const token = this.vm?.auth?.accessToken || '';
    if (!token || !this.profileData || this.profileSaving) return;
    this.profileSaving = true;
    this.profileError = '';
    this.profileSuccess = '';
    try {
      this.profileData = await this.profileService.save(token, {
        legalFirstName: this.profileLegalFirstName,
        legalLastName: this.profileLegalLastName,
        preferredName: this.profilePreferredName
      });
      this.accountIdentity = this.profileData.identity || null;
      this.profileSuccess = 'Your personal information has been updated.';
    } catch (error) {
      this.profileError = error instanceof Error ? error.message : 'Unable to save your profile.';
    } finally {
      this.profileSaving = false;
    }
  }

  get profileDisplayName(): string {
    return this.profileData?.identity?.displayName || this.profileData?.account?.email || 'Profile';
  }

  get profileCreatedAt(): string {
    const value = this.profileData?.account?.createdAt;
    if (!value) return 'Not available';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Not available' : new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(date);
  }

  get workspaceInitial(): string {
    return (this.vm?.activeCompanyName || 'B').trim().slice(0, 1).toUpperCase();
  }

  private async loadAccountIdentity(): Promise<void> {
    const token = this.vm?.auth?.accessToken || '';
    if (!token || token === this.identityRequestToken) return;
    this.identityRequestToken = token;
    try {
      const result = await this.profileService.load(token);
      if (this.vm?.auth?.accessToken === token) this.accountIdentity = result.identity || null;
    } catch {
      this.accountIdentity = null;
    }
  }

  get avatarUrl(): string {
    const user = this.vm.auth?.user;
    return user?.avatarUrl || user?.avatar_url || user?.photoUrl || user?.imageUrl || '';
  }

  get userName(): string {
    const person = this.accountIdentity?.person;
    const preferredName = person?.preferredName?.trim();
    if (preferredName) return preferredName;
    const legalName = [person?.legalFirstName, person?.legalLastName].filter(Boolean).join(' ').trim();
    if (legalName) return legalName;
    return this.accountIdentity?.displayName?.trim() || this.vm.signedEmail;
  }

  get avatarInitials(): string {
    const parts = this.userName.trim().split(/\\s+/).filter(Boolean);
    return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0]?.slice(0, 2) || 'U').toUpperCase();
  }

  get roleLabel(): string {
    if (this.vm.auth?.platformRole === 'superadmin') return 'Super Admin';
    const workspaceRole = String(this.vm.activeCompanyRole || '').trim();
    if (workspaceRole && workspaceRole !== 'Workspace') return this.formatRole(workspaceRole);
    const roles = Array.isArray(this.vm.auth?.user?.roles) ? this.vm.auth.user.roles : [];
    return roles.length ? this.formatRole(String(roles[0])) : 'User';
  }

  private formatRole(role: string): string {
    const labels: Record<string, string> = { admin: 'Admin', manager: 'Manager', member: 'Member', guest: 'Guest', user: 'User', service: 'Service' };
    return labels[role.toLowerCase()] || role;
  }

  get currentPage(): string {
    if (this.vm.path === '/dashboard/profile') { void this.loadProfile(); return 'profile'; }
    if (this.vm.path === '/dashboard/account-settings') return 'account-settings';
    if (this.vm.path === '/dashboard/activity') return 'activity';
    return 'dashboard';
  }

  toggleMenu(): void { this.notificationsOpen = false; this.menuOpen = !this.menuOpen; }
  openProfile(): void { this.menuOpen = false; this.vm.navigateSection('profile'); }
  openAccountSettings(): void { this.menuOpen = false; this.vm.navigateSection('account-settings'); }
  openActivity(): void { this.menuOpen = false; this.vm.navigateSection('activity'); }
  signOut(): void { this.menuOpen = false; void this.vm.logout(); }

  @HostListener('document:click', ['$event'])
  closeOnOutsideClick(event: MouseEvent): void {
    if (this.menuOpen && !this.element.nativeElement.contains(event.target as Node)) this.menuOpen = false;
    if (this.notificationsOpen && !this.element.nativeElement.contains(event.target as Node)) this.notificationsOpen = false;
  }

  @HostListener('document:keydown.escape')
  closeOnEscape(): void { this.menuOpen = false; this.notificationsOpen = false; }
}
