import type { AppComponent } from '../../../app.component';
import {
  BeeProfileService,
  type BeeAccountIdentity,
  type BeeAccountProfile
} from '../../../profile/profile.service';

/**
 * Template-neutral Profile and account-identity state.
 *
 * Native and Nebula inherit the same loading, editing, validation feedback,
 * identity resolution and role formatting. Their templates remain responsible
 * for all markup, layout and styling.
 */
export abstract class BeeProfileController {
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
  private profileLoadPromise: Promise<BeeAccountProfile> | null = null;
  private profileLoadPromiseToken = '';

  protected abstract get profileVm(): AppComponent;

  protected constructor(private readonly profileService: BeeProfileService) {}

  protected async loadProfile(): Promise<void> {
    const token = this.profileVm?.auth?.accessToken || '';
    if (!token || (token === this.profileRequestToken && (this.profileData || this.profileLoading))) return;

    this.profileRequestToken = token;
    this.profileLoading = true;
    this.profileError = '';
    this.profileSuccess = '';

    try {
      const result = await this.loadProfileData(token);
      if (this.profileVm?.auth?.accessToken !== token) return;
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
    const token = this.profileVm?.auth?.accessToken || '';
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
    return Number.isNaN(date.getTime())
      ? 'Not available'
      : new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(date);
  }

  get workspaceInitial(): string {
    return (this.profileVm?.activeCompanyName || 'B').trim().slice(0, 1).toUpperCase();
  }

  private loadProfileData(token: string): Promise<BeeAccountProfile> {
    if (this.profileLoadPromise && this.profileLoadPromiseToken === token) {
      return this.profileLoadPromise;
    }

    const request = this.profileService.load(token);
    this.profileLoadPromise = request;
    this.profileLoadPromiseToken = token;

    void request.then(
      () => this.clearProfileLoadPromise(request),
      () => this.clearProfileLoadPromise(request)
    );

    return request;
  }

  private clearProfileLoadPromise(request: Promise<BeeAccountProfile>): void {
    if (this.profileLoadPromise !== request) return;
    this.profileLoadPromise = null;
    this.profileLoadPromiseToken = '';
  }

  async loadAccountIdentity(): Promise<void> {
    const token = this.profileVm?.auth?.accessToken || '';
    if (!token || token === this.identityRequestToken) return;

    this.identityRequestToken = token;
    try {
      const result = await this.loadProfileData(token);
      if (this.profileVm?.auth?.accessToken === token) this.accountIdentity = result.identity || null;
    } catch {
      this.accountIdentity = null;
    }
  }

  get avatarUrl(): string {
    const user = this.profileVm.auth?.user;
    return user?.avatarUrl || user?.avatar_url || user?.photoUrl || user?.imageUrl || '';
  }

  get userName(): string {
    const person = this.accountIdentity?.person;
    const preferredName = person?.preferredName?.trim();
    if (preferredName) return preferredName;

    const legalName = [person?.legalFirstName, person?.legalLastName].filter(Boolean).join(' ').trim();
    if (legalName) return legalName;

    return this.accountIdentity?.displayName?.trim() || this.profileVm.signedEmail;
  }

  get avatarInitials(): string {
    const parts = this.userName.trim().split(/\s+/).filter(Boolean);
    return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0]?.slice(0, 2) || 'U').toUpperCase();
  }

  get roleLabel(): string {
    if (this.profileVm.auth?.platformRole === 'superadmin') return 'Super Admin';
    const workspaceRole = String(this.profileVm.activeCompanyRole || '').trim();
    if (workspaceRole && workspaceRole !== 'Workspace') return this.formatRole(workspaceRole);

    const roles = Array.isArray(this.profileVm.auth?.user?.roles) ? this.profileVm.auth.user.roles : [];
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
}
