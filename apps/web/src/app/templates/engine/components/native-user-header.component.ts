import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BeeTemplateEngine } from '../../template-engine.service';
import type { BeeTemplateHeaderMenuItem } from '../header-config.types';

@Component({
  selector: 'bee-native-user-header',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <header class="tw:flex tw:w-full tw:items-center tw:justify-end tw:px-4 tw:py-3 tw:sm:px-6">
      <div class="tw:relative tw:flex tw:items-center tw:gap-4">
        @if (notificationConfig) {
          <a class="bee-native-header-icon" [href]="notificationConfig.route || '/dashboard/notifications'" aria-label="Notifications" title="Notifications">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>
          </a>
        }
        @if (settingsButtonConfig) {
          <a class="bee-native-header-icon" [href]="settingsButtonConfig.route || '/dashboard/account-settings'" aria-label="Settings" title="Settings">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z"/></svg>
          </a>
        }

        @if (avatarConfig) {
          <button type="button" class="tw:flex tw:items-center tw:gap-3 tw:border-0 tw:bg-transparent tw:p-0 tw:text-left tw:shadow-none tw:outline-none tw:transition-colors tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-blue-600" aria-label="Open user menu" aria-haspopup="menu" [attr.aria-expanded]="menuOpen" (click)="toggleMenu()">
            <span class="tw:flex tw:size-10 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-full tw:bg-slate-200 tw:text-sm tw:font-semibold tw:text-slate-700 tw:dark:bg-slate-700 tw:dark:text-slate-100" [ngClass]="avatarConfig.classes">{{ initials }}</span>
          </button>
        }

        @if (identityAvatarConfig) {
          <button type="button" class="tw:flex tw:items-center tw:gap-3 tw:border-0 tw:bg-transparent tw:p-0 tw:text-left tw:shadow-none tw:outline-none tw:transition-colors tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-blue-600" aria-label="Open user menu" aria-haspopup="menu" [attr.aria-expanded]="menuOpen" (click)="toggleMenu()">
            <span class="tw:flex tw:size-10 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-full tw:bg-slate-200 tw:text-sm tw:font-semibold tw:text-slate-700 tw:dark:bg-slate-700 tw:dark:text-slate-100" [ngClass]="identityAvatarConfig.classes">{{ initials }}</span>
            <span class="tw:flex tw:min-w-0 tw:flex-col tw:items-start tw:justify-center tw:gap-0.5">
              <span class="tw:text-[11px] tw:font-medium tw:uppercase tw:tracking-wide tw:text-slate-500 tw:dark:text-slate-400">{{ userRole }}</span>
              <span class="tw:max-w-48 tw:truncate tw:text-sm tw:font-semibold tw:text-slate-800 tw:dark:text-slate-100">{{ userName }}</span>
            </span>
          </button>
        }

        @if (dropdownConfig) {
          <nav class="bee-native-user-menu tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-48 tw:origin-top-right tw:overflow-hidden tw:rounded-xl tw:border tw:border-slate-200 tw:bg-white tw:p-1 tw:shadow-xl tw:dark:border-slate-700 tw:dark:bg-slate-900"
            [ngClass]="dropdownPanelClasses" [attr.aria-hidden]="!menuOpen" [attr.inert]="menuOpen ? null : ''" aria-label="User menu" role="menu">
            @if (dropdownConfig.showIdentity) {
              <div class="bee-native-user-menu__identity">
                <span class="bee-native-user-menu__avatar">{{ initials }}</span>
                <span class="bee-native-user-menu__identity-copy"><strong>{{ userName }}</strong><small>{{ userEmail }}</small></span>
              </div>
            }
            @for (item of menuItems; track item.id) {
              <a [href]="item.route" class="bee-native-user-menu__item tw:flex tw:items-center tw:gap-2 tw:rounded-lg tw:px-3 tw:py-2 tw:text-sm tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800 tw:dark:focus-visible:bg-slate-800" role="menuitem">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true">
                  @switch (item.icon) {
                    @case ('circle-user') { <circle cx="12" cy="12" r="10"/><circle cx="12" cy="8" r="3"/><path d="M6.5 19a6 6 0 0 1 11 0"/> }
                    @case ('id-card') { <rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.8-1.5 5.2-1.5 6 0M14 10h4M14 14h4"/> }
                    @case ('settings') { <circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z"/> }
                    @case ('activity') { <path d="M3 12h4l3-8 4 16 3-8h4"/> }
                    @default { <circle cx="12" cy="8" r="3"/><path d="M5 20a7 7 0 0 1 14 0"/> }
                  }
                </svg>
                <span>{{ item.label }}</span>
              </a>
            }
            <div class="bee-native-user-menu__divider"></div>
            <button type="button" class="bee-native-user-menu__item bee-native-user-menu__signout tw:flex tw:w-full tw:items-center tw:gap-2 tw:rounded-lg tw:px-3 tw:py-2 tw:text-sm tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800" role="menuitem" (click)="requestLogout()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true">
                @switch (dropdownConfig.logoutIcon || 'log-out') {
                  @case ('door-open') { <path d="M13 4h7v16h-7"/><path d="M3 12h11m-4-4 4 4-4 4"/><path d="M13 4 7 6v12l6 2"/> }
                  @case ('arrow-right-from-line') { <path d="M3 12h12m-4-4 4 4-4 4M21 5v14"/> }
                  @default { <path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/> }
                }
              </svg>
              <span>{{ dropdownConfig.logoutLabel || 'Logout' }}</span>
            </button>
          </nav>
        }
      </div>
    </header>
  `,
})
export class BeeNativeUserHeaderComponent {
  @Input() initials = 'U';
  @Input() userName = 'User';
  @Input() userRole = 'Member';
  @Input() userEmail = '';
  @Output() logoutRequested = new EventEmitter<void>();

  menuOpen = false;

  constructor(readonly templates: BeeTemplateEngine) {}

  get notificationConfig() { return this.templates.headerElementConfig('notification-button'); }
  get settingsButtonConfig() { return this.templates.headerElementConfig('settings-button'); }
  get avatarConfig() { return this.templates.headerElementConfig('user-avatar'); }
  get identityAvatarConfig() { return this.templates.headerElementConfig('user-avatar-identity'); }
  get simpleDropdownConfig() { return this.templates.headerElementConfig('user-dropdown'); }
  get slideDropdownConfig() { return this.templates.headerElementConfig('user-dropdown-slide'); }
  get dropdownConfig() { return this.slideDropdownConfig ?? this.simpleDropdownConfig; }
  get menuItems(): BeeTemplateHeaderMenuItem[] {
    return this.dropdownConfig?.menuItems ?? [
      { id: 'profile', label: 'Profile', route: '/dashboard/profile', icon: 'user' },
    ];
  }

  get dropdownPanelClasses(): string {
    if (this.slideDropdownConfig) {
      const closed = 'tw:pointer-events-none tw:invisible tw:translate-x-4 tw:opacity-0';
      const open = 'tw:pointer-events-auto tw:visible tw:translate-x-0 tw:opacity-100';
      return [this.menuOpen ? open : closed, 'tw:right-0 tw:top-full tw:transition-[opacity,transform,visibility] tw:duration-300 tw:ease-out', this.dropdownConfig?.classes ?? ''].filter(Boolean).join(' ');
    }
    return [
      this.menuOpen ? 'tw:pointer-events-auto tw:visible tw:right-0 tw:top-full tw:transition-none' : 'tw:pointer-events-none tw:invisible tw:right-0 tw:top-full tw:transition-none',
      this.dropdownConfig?.classes ?? '',
    ].filter(Boolean).join(' ');
  }

  toggleMenu(): void { this.menuOpen = !this.menuOpen; }
  requestLogout(): void {
    this.menuOpen = false;
    this.logoutRequested.emit();
  }
}
