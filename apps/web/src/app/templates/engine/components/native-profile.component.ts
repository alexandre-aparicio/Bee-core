import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, ChangeDetectionStrategy, Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BeeIconComponent } from '../../../core/icons/bee-icon.component';
import { BeeTranslatePipe } from '../../../i18n/bee-translate.pipe';

type AccountProfile = {
  account: { id: string; email: string; enabled: boolean; createdAt?: string };
  identity: {
    id: string;
    type: 'person';
    displayName: string;
    person: { legalFirstName?: string; legalLastName?: string; preferredName?: string };
  };
};

export type BeeNativeProfileFormMode = 'form' | 'modal';

@Component({
  selector: 'bee-native-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, BeeIconComponent, BeeTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading) {
      <div class="tw:flex tw:min-h-52 tw:items-center tw:justify-center tw:gap-3 tw:text-sm tw:text-[var(--bee-text-muted)]" role="status">
        <span class="tw:size-5 tw:animate-spin tw:rounded-full tw:border-2 tw:border-[var(--bee-border)] tw:border-t-[var(--bee-accent)]"></span>
        {{ 'profile.loading' | beeT }}
      </div>
    } @else {
      @if (error) {
        <div class="bee-native-feedback bee-native-feedback--error tw:mb-4 tw:rounded-lg tw:bg-red-500/10 tw:p-3 tw:text-sm tw:text-red-600" role="alert">{{ error }}</div>
      }
      @if (success) {
        <div class="bee-native-feedback bee-native-feedback--success tw:mb-4 tw:rounded-lg tw:bg-emerald-500/10 tw:p-3 tw:text-sm tw:text-emerald-600" role="status">{{ success | beeT }}</div>
      }
      @if (profile) {
        <div class="tw:grid tw:min-w-0 tw:grid-cols-1 tw:gap-4 lg:tw:grid-cols-2">
          <section class="bee-native-card bee-native-card--identity tw:min-w-0 tw:rounded-xl tw:border tw:border-[var(--bee-border)] tw:bg-[var(--bee-surface-raised)] tw:shadow-sm tw:p-5" aria-labelledby="profile-identity-title">
            <header class="bee-native-card__header tw:mb-5 tw:flex tw:items-center tw:gap-3">
              <span class="bee-native-card__icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-lg tw:bg-[var(--bee-surface-deep)] tw:text-[var(--bee-accent)]"><bee-icon name="user" size="19px" /></span>
              <div class="tw:min-w-0">
                <h2 id="profile-identity-title" class="bee-native-card__title tw:m-0 tw:text-base tw:font-semibold tw:text-[var(--bee-text)]">{{ 'profile.personal.title' | beeT }}</h2>
                <p class="tw:mt-1 tw:text-xs tw:text-[var(--bee-text-muted)]">{{ 'profile.personal.description' | beeT }}</p>
              </div>
              @if (mode === 'modal') {
                <button type="button" class="bee-native-button bee-native-button--secondary tw:ml-auto tw:rounded-lg tw:border tw:border-[var(--bee-border)] tw:px-3 tw:py-2 tw:text-xs tw:font-semibold" (click)="openEditor()">{{ 'profile.edit' | beeT }}</button>
              }
            </header>
            @if (mode === 'form') {
              <ng-container *ngTemplateOutlet="profileForm"></ng-container>
            } @else {
              <dl class="bee-native-details tw:grid tw:gap-3">
                <div><dt>{{ 'profile.personal.legalFirstName' | beeT }}</dt><dd>{{ profile.identity.person.legalFirstName || '—' }}</dd></div>
                <div><dt>{{ 'profile.personal.legalLastName' | beeT }}</dt><dd>{{ profile.identity.person.legalLastName || '—' }}</dd></div>
                <div><dt>{{ 'profile.personal.preferredName' | beeT }}</dt><dd>{{ profile.identity.person.preferredName || '—' }}</dd></div>
              </dl>
            }
          </section>

          <section class="bee-native-card tw:min-w-0 tw:rounded-xl tw:border tw:border-[var(--bee-border)] tw:bg-[var(--bee-surface-raised)] tw:shadow-sm tw:p-5" aria-labelledby="profile-account-title">
            <header class="bee-native-card__header tw:mb-4 tw:flex tw:items-center tw:gap-3">
              <span class="bee-native-card__icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-lg tw:bg-[var(--bee-surface-deep)] tw:text-[var(--bee-accent)]"><bee-icon name="security" size="19px" /></span>
              <div><h2 id="profile-account-title" class="bee-native-card__title tw:m-0 tw:text-base tw:font-semibold tw:text-[var(--bee-text)]">{{ 'profile.account.title' | beeT }}</h2><p class="tw:mt-1 tw:text-xs tw:text-[var(--bee-text-muted)]">{{ 'profile.account.description' | beeT }}</p></div>
            </header>
            <dl class="bee-native-details tw:grid tw:gap-3">
              <div><dt>{{ 'profile.account.email' | beeT }}</dt><dd>{{ profile.account.email }}</dd></div>
              <div><dt>{{ 'profile.account.status' | beeT }}</dt><dd><span class="bee-native-status" [class.bee-native-status--inactive]="!profile.account.enabled">{{ (profile.account.enabled ? 'profile.account.active' : 'profile.account.disabled') | beeT }}</span></dd></div>
              <div><dt>{{ 'profile.account.created' | beeT }}</dt><dd>{{ createdAtLabel }}</dd></div>
            </dl>
            <p class="bee-native-note tw:mt-4 tw:rounded-lg tw:bg-[var(--bee-surface-deep)] tw:p-3 tw:text-xs tw:leading-5 tw:text-[var(--bee-text-muted)]">{{ 'profile.account.note' | beeT }}</p>
          </section>

          <section class="bee-native-card tw:min-w-0 tw:rounded-xl tw:border tw:border-[var(--bee-border)] tw:bg-[var(--bee-surface-raised)] tw:shadow-sm tw:p-5" aria-labelledby="profile-workspace-title">
            <header class="bee-native-card__header tw:mb-4 tw:flex tw:items-center tw:gap-3">
              <span class="bee-native-card__icon tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-lg tw:bg-[var(--bee-surface-deep)] tw:text-[var(--bee-accent)]"><bee-icon name="company" size="19px" /></span>
              <div><h2 id="profile-workspace-title" class="bee-native-card__title tw:m-0 tw:text-base tw:font-semibold tw:text-[var(--bee-text)]">{{ 'profile.workspace.title' | beeT }}</h2><p class="tw:mt-1 tw:text-xs tw:text-[var(--bee-text-muted)]">{{ 'profile.workspace.description' | beeT }}</p></div>
            </header>
            <div class="tw:flex tw:items-center tw:gap-3">
              <span class="bee-native-workspace-mark tw:grid tw:size-11 tw:shrink-0 tw:place-items-center tw:rounded-lg tw:bg-emerald-500/10 tw:font-bold tw:text-emerald-600">{{ (workspaceName || 'B').slice(0, 1).toUpperCase() }}</span>
              <div class="tw:grid tw:min-w-0 tw:gap-1"><strong class="tw:truncate tw:text-sm">{{ workspaceName || 'Bee workspace' }}</strong><span class="tw:text-xs tw:text-[var(--bee-text-muted)]">{{ workspaceRole || 'Member' }}</span></div>
            </div>
            <p class="bee-native-note tw:mt-4 tw:rounded-lg tw:bg-[var(--bee-surface-deep)] tw:p-3 tw:text-xs tw:leading-5 tw:text-[var(--bee-text-muted)]">{{ 'profile.workspace.note' | beeT }}</p>
          </section>
        </div>
      }
    }

    @if (editorOpen && profile && mode === 'modal') {
      <div class="bee-native-modal-backdrop tw:fixed tw:inset-0 tw:z-[100] tw:flex tw:items-center tw:justify-center tw:p-4" (click)="closeEditor()">
        <section class="bee-native-modal tw:w-full tw:max-w-xl tw:rounded-xl tw:border tw:border-[var(--bee-border)] tw:bg-[var(--bee-surface-raised)] tw:p-6 tw:shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="profile-editor-title" (click)="$event.stopPropagation()">
          <header class="tw:mb-5 tw:flex tw:items-start tw:justify-between tw:gap-4">
            <div><h2 id="profile-editor-title" class="tw:text-lg tw:font-semibold">{{ 'profile.personal.editTitle' | beeT }}</h2><p class="tw:mt-1 tw:text-sm tw:text-[var(--bee-text-muted)]">{{ 'profile.personal.description' | beeT }}</p></div>
            <button type="button" class="bee-native-button bee-native-button--icon tw:rounded-lg tw:px-3 tw:py-2" [attr.aria-label]="'profile.close' | beeT" (click)="closeEditor()">×</button>
          </header>
          <ng-container *ngTemplateOutlet="profileForm"></ng-container>
        </section>
      </div>
    }

    <ng-template #profileForm>
      <form (ngSubmit)="saveProfile()" class="tw:grid tw:gap-4">
        <label class="bee-native-field tw:grid tw:gap-2 tw:text-xs tw:font-semibold tw:text-[var(--bee-text)]"><span>{{ 'profile.personal.legalFirstName' | beeT }}</span><input name="legalFirstName" [(ngModel)]="legalFirstName" maxlength="120" autocomplete="given-name" class="tw:w-full tw:min-w-0 tw:rounded-lg tw:border tw:border-[var(--bee-border)] tw:bg-[var(--bee-surface-deep)] tw:px-3 tw:py-2.5 tw:text-sm tw:font-normal tw:text-[var(--bee-text)] focus:tw:outline-none focus:tw:ring-2 focus:tw:ring-[var(--bee-accent)]"></label>
        <label class="bee-native-field tw:grid tw:gap-2 tw:text-xs tw:font-semibold tw:text-[var(--bee-text)]"><span>{{ 'profile.personal.legalLastName' | beeT }}</span><input name="legalLastName" [(ngModel)]="legalLastName" maxlength="120" autocomplete="family-name" class="tw:w-full tw:min-w-0 tw:rounded-lg tw:border tw:border-[var(--bee-border)] tw:bg-[var(--bee-surface-deep)] tw:px-3 tw:py-2.5 tw:text-sm tw:font-normal tw:text-[var(--bee-text)] focus:tw:outline-none focus:tw:ring-2 focus:tw:ring-[var(--bee-accent)]"></label>
        <label class="bee-native-field tw:grid tw:gap-2 tw:text-xs tw:font-semibold tw:text-[var(--bee-text)]"><span>{{ 'profile.personal.preferredName' | beeT }}</span><input name="preferredName" [(ngModel)]="preferredName" maxlength="120" autocomplete="nickname" class="tw:w-full tw:min-w-0 tw:rounded-lg tw:border tw:border-[var(--bee-border)] tw:bg-[var(--bee-surface-deep)] tw:px-3 tw:py-2.5 tw:text-sm tw:font-normal tw:text-[var(--bee-text)] focus:tw:outline-none focus:tw:ring-2 focus:tw:ring-[var(--bee-accent)]"><small>{{ 'profile.personal.preferredHelp' | beeT }}</small></label>
        <div class="tw:flex tw:justify-end tw:gap-2">
          @if (mode === 'modal') { <button type="button" class="bee-native-button bee-native-button--secondary tw:rounded-lg tw:border tw:border-[var(--bee-border)] tw:px-3 tw:py-2 tw:text-xs tw:font-semibold" (click)="closeEditor()">{{ 'profile.cancel' | beeT }}</button> }
          <button type="submit" class="bee-native-button tw:rounded-lg tw:bg-[var(--bee-accent)] tw:px-4 tw:py-2.5 tw:text-xs tw:font-bold tw:text-[var(--bee-accent-text)] disabled:tw:opacity-50" [disabled]="busy">{{ (busy ? 'profile.saving' : 'profile.save') | beeT }}</button>
        </div>
      </form>
    </ng-template>
  `,
})
export class BeeNativeProfileComponent implements OnChanges {
  @Input({ required: true }) accessToken = '';
  @Input() workspaceName = '';
  @Input() workspaceRole = '';
  @Input() mode: BeeNativeProfileFormMode = 'form';

  profile: AccountProfile | null = null;
  legalFirstName = '';
  legalLastName = '';
  preferredName = '';
  loading = true;
  busy = false;
  error = '';
  success = '';
  editorOpen = false;
  private requestRevision = 0;

  constructor(private readonly changeDetector: ChangeDetectorRef) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['accessToken']) void this.load();
  }

  private async request(path: string, init: RequestInit = {}): Promise<any> {
    const headers = new Headers(init.headers || {});
    headers.set('authorization', 'Bearer ' + this.accessToken);
    if (init.body) headers.set('content-type', 'application/json');
    const response = await fetch('/api' + path, { ...init, headers, credentials: 'same-origin', cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not complete the operation');
    return result;
  }

  async load(): Promise<void> {
    const revision = ++this.requestRevision;
    this.loading = true;
    this.error = '';
    this.success = '';
    this.profile = null;
    if (!this.accessToken) {
      this.loading = false;
      this.error = 'No active session.';
      this.changeDetector.detectChanges();
      return;
    }
    this.changeDetector.detectChanges();
    try {
      const result = await this.request('/accounts/me');
      if (revision !== this.requestRevision) return;
      this.profile = result as AccountProfile;
      this.legalFirstName = result.identity?.person?.legalFirstName || '';
      this.legalLastName = result.identity?.person?.legalLastName || '';
      this.preferredName = result.identity?.person?.preferredName || '';
    } catch (error) {
      if (revision === this.requestRevision) this.error = error instanceof Error ? error.message : 'Could not load your profile.';
    } finally {
      if (revision === this.requestRevision) {
        this.loading = false;
        this.changeDetector.detectChanges();
      }
    }
  }

  openEditor(): void {
    this.error = '';
    this.success = '';
    this.editorOpen = true;
  }

  closeEditor(): void {
    this.editorOpen = false;
    if (this.profile) {
      this.legalFirstName = this.profile.identity.person.legalFirstName || '';
      this.legalLastName = this.profile.identity.person.legalLastName || '';
      this.preferredName = this.profile.identity.person.preferredName || '';
    }
  }

  async saveProfile(): Promise<void> {
    if (this.busy || !this.profile) return;
    if (![this.legalFirstName, this.legalLastName, this.preferredName].some(value => value.trim())) {
      this.error = 'Enter at least one valid name.';
      return;
    }
    this.busy = true;
    this.error = '';
    this.success = '';
    try {
      const result = await this.request('/accounts/me/profile', {
        method: 'PATCH',
        body: JSON.stringify({ legalFirstName: this.legalFirstName, legalLastName: this.legalLastName, preferredName: this.preferredName })
      });
      this.profile = { ...this.profile, identity: { ...this.profile.identity, ...result.identity } };
      this.success = 'profile.saved';
      this.editorOpen = false;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Could not save your profile.';
    } finally {
      this.busy = false;
      this.changeDetector.detectChanges();
    }
  }

  get createdAtLabel(): string {
    const value = this.profile?.account?.createdAt;
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(date);
  }
}
