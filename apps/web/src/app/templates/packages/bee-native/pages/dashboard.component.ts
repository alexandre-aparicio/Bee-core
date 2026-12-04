import { ChangeDetectionStrategy, Component, ElementRef, HostListener, Input, OnInit } from '@angular/core';
import type { AppComponent } from '../../../../app.component';

type AccountIdentity = {
  displayName?: string;
  person?: {
    preferredName?: string;
    legalFirstName?: string;
    legalLastName?: string;
  };
};

@Component({
  selector: 'bee-template-bee-native-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: '../components/user-dropdown/user-dropdown.component.css',
  template: `
    <div class="tw:min-h-screen tw:bg-white tw:text-slate-700">
      <header class="native-header tw:flex tw:h-[74px] tw:items-center tw:justify-end tw:border-b tw:border-slate-200 tw:bg-white tw:px-4">
        <div class="native-header-tools tw:flex tw:items-center tw:gap-7">
          <button type="button" class="native-header-icon native-focus" aria-label="Notifications">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg><i></i>
          </button>
          <div class="native-user-dropdown">
            <button type="button" class="native-user-trigger native-focus tw:flex tw:items-center tw:gap-3" aria-label="Open user menu" [attr.aria-expanded]="menuOpen" aria-haspopup="menu" (click)="toggleMenu()">
              @if (avatarUrl) { <img [src]="avatarUrl" [alt]="userName" class="native-avatar tw:h-10 tw:w-10"> }
              @else { <span class="native-avatar-fallback tw:h-10 tw:w-10 tw:text-sm">{{ avatarInitials }}</span> }
              <span class="native-trigger-name tw:flex tw:flex-col tw:items-start tw:leading-tight"><span class="tw:text-sm">{{ roleLabel }}</span><strong class="tw:text-base">{{ userName }}</strong></span>
            </button>
            @if (menuOpen) {
              <div class="native-user-panel native-menu" role="menu">
                <div class="native-user-identity native-divider">
                  @if (avatarUrl) { <img [src]="avatarUrl" [alt]="userName" class="native-avatar tw:h-[50px] tw:w-[50px]"> }
                  @else { <span class="native-avatar-fallback tw:h-[50px] tw:w-[50px] tw:text-base">{{ avatarInitials }}</span> }
                  <div class="tw:min-w-0 tw:flex-1"><p class="native-identity-name">{{ userName }}</p><p class="native-identity-email">{{ vm.signedEmail }}</p></div>
                </div>
                <nav class="native-user-actions" aria-label="User menu">
                  <button type="button" role="menuitem" class="native-menu-item native-user-action" (click)="openProfile()"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1a7 7 0 0 1 14 0v1Z"/></svg><span>Profile</span></button>
                  <button type="button" role="menuitem" class="native-menu-item native-user-action" (click)="openAccountSettings()"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="white"/><circle cx="15" cy="12" r="2" fill="white"/><circle cx="11" cy="18" r="2" fill="white"/></svg><span>Account Setting</span></button>
                  <button type="button" role="menuitem" class="native-menu-item native-user-action" (click)="openActivity()"><svg viewBox="0 0 24 24"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg><span>Activity Log</span></button>
                </nav>
                <div class="native-user-footer"><button type="button" role="menuitem" class="native-menu-item native-user-action" (click)="signOut()"><svg viewBox="0 0 24 24"><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></svg><span>Sign Out</span></button></div>
              </div>
            }
          </div>
        </div>
      </header>
      @if (currentPage === 'profile') {
        <main class="native-page-content"><h1>Profile</h1><p>Manage your personal profile information.</p><section class="native-content-card"><div class="native-profile-heading">@if (avatarUrl) { <img [src]="avatarUrl" [alt]="userName" class="native-avatar tw:h-16 tw:w-16"> } @else { <span class="native-avatar-fallback tw:h-16 tw:w-16">{{ avatarInitials }}</span> }<div><h2>{{ userName }}</h2><p>{{ vm.signedEmail }}</p></div></div></section></main>
      } @else if (currentPage === 'account-settings') {
        <main class="native-page-content"><h1>Account Settings</h1><p>Manage your account preferences and security.</p><section class="native-content-card"><h2>Account information</h2><p>{{ userName }}</p><p>{{ vm.signedEmail }}</p></section><section class="native-content-card"><h2>Security</h2><p>Account security settings will be available here.</p></section></main>
      } @else if (currentPage === 'activity') {
        <main class="native-page-content"><h1>Activity Log</h1><p>Review your recent account activity.</p><section class="native-content-card"><p>Your activity history will appear here when available.</p></section></main>
      }
    </div>
  `
})
export class BeeNativePageComponent implements OnInit {
  @Input({ required: true }) vm!: AppComponent;
  menuOpen = false;
  accountIdentity: AccountIdentity | null = null;
  private identityRequestToken = '';

  constructor(private readonly element: ElementRef<HTMLElement>) {}

  ngOnInit(): void { void this.loadAccountIdentity(); }

  private async loadAccountIdentity(): Promise<void> {
    const token = this.vm?.auth?.accessToken || '';
    if (!token || token === this.identityRequestToken) return;
    this.identityRequestToken = token;
    try {
      const response = await fetch('/api/accounts/me', {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { authorization: 'Bearer ' + token }
      });
      if (!response.ok) throw new Error('Could not load account identity');
      const result = await response.json();
      if (this.vm?.auth?.accessToken === token) this.accountIdentity = result.identity || null;
    } catch {
      // Keep the dashboard available; use the authenticated session fallback if
      // the optional account identity endpoint is temporarily unavailable.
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
    const labels: Record<string, string> = {
      admin: 'Admin',
      manager: 'Manager',
      member: 'Member',
      guest: 'Guest',
      user: 'User',
      service: 'Service'
    };
    return labels[role.toLowerCase()] || role;
  }

  get currentPage(): string {
    if (this.vm.path === '/dashboard/profile') return 'profile';
    if (this.vm.path === '/dashboard/account-settings') return 'account-settings';
    if (this.vm.path === '/dashboard/activity') return 'activity';
    return 'dashboard';
  }

  toggleMenu(): void { this.menuOpen = !this.menuOpen; }
  openProfile(): void { this.menuOpen = false; this.vm.navigateSection('profile'); }
  openAccountSettings(): void { this.menuOpen = false; this.vm.navigateSection('account-settings'); }
  openActivity(): void { this.menuOpen = false; this.vm.navigateSection('activity'); }
  signOut(): void { this.menuOpen = false; void this.vm.logout(); }

  @HostListener('document:click', ['$event'])
  closeOnOutsideClick(event: MouseEvent): void {
    if (this.menuOpen && !this.element.nativeElement.contains(event.target as Node)) this.menuOpen = false;
  }

  @HostListener('document:keydown.escape')
  closeOnEscape(): void { this.menuOpen = false; }
}
