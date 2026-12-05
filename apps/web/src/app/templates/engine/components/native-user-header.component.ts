import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BeeTemplateEngine } from '../../template-engine.service';

@Component({
  selector: 'bee-native-user-header',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <header class="tw:flex tw:w-full tw:items-center tw:justify-end tw:px-4 tw:py-3 tw:sm:px-6">
      <div class="tw:relative">
        @if (avatarConfig) {
          <button
            type="button"
            class="tw:flex tw:items-center tw:gap-3 tw:border-0 tw:bg-transparent tw:p-0 tw:text-left tw:shadow-none tw:outline-none tw:transition-colors tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-blue-600"
            aria-label="Open user menu"
            aria-haspopup="menu"
            [attr.aria-expanded]="menuOpen"
            (click)="toggleMenu()"
          >
            <span
              class="tw:flex tw:size-10 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-full tw:bg-slate-200 tw:text-sm tw:font-semibold tw:text-slate-700 tw:dark:bg-slate-700 tw:dark:text-slate-100"
              [ngClass]="avatarConfig.classes"
            >{{ initials }}</span>
          </button>
        }

        @if (identityAvatarConfig) {
          <button
            type="button"
            class="tw:flex tw:items-center tw:gap-3 tw:border-0 tw:bg-transparent tw:p-0 tw:text-left tw:shadow-none tw:outline-none tw:transition-colors tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-blue-600"
            aria-label="Open user menu"
            aria-haspopup="menu"
            [attr.aria-expanded]="menuOpen"
            (click)="toggleMenu()"
          >
            <span
              class="tw:flex tw:size-10 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-full tw:bg-slate-200 tw:text-sm tw:font-semibold tw:text-slate-700 tw:dark:bg-slate-700 tw:dark:text-slate-100"
              [ngClass]="identityAvatarConfig.classes"
            >{{ initials }}</span>
            <span class="tw:flex tw:min-w-0 tw:flex-col tw:items-start tw:justify-center tw:gap-0.5">
              <span class="tw:text-[11px] tw:font-medium tw:uppercase tw:tracking-wide tw:text-slate-500 tw:dark:text-slate-400">{{ userRole }}</span>
              <span class="tw:max-w-48 tw:truncate tw:text-sm tw:font-semibold tw:text-slate-800 tw:dark:text-slate-100">{{ userName }}</span>
            </span>
          </button>
        }

        @if (dropdownConfig) {
          <nav
            class="tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-48 tw:origin-top-right tw:overflow-hidden tw:rounded-xl tw:border tw:border-slate-200 tw:bg-white tw:p-1 tw:shadow-xl tw:dark:border-slate-700 tw:dark:bg-slate-900"
            [ngClass]="dropdownPanelClasses"
            [attr.aria-hidden]="!menuOpen"
            [attr.inert]="menuOpen ? null : ''"
            aria-label="User menu"
            role="menu"
          >
            <a href="/dashboard/profile" class="tw:flex tw:items-center tw:gap-2 tw:rounded-lg tw:px-3 tw:py-2 tw:text-sm tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800 tw:dark:focus-visible:bg-slate-800" role="menuitem">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true">
                @switch (dropdownConfig.profileIcon || 'user') {
                  @case ('circle-user') { <circle cx="12" cy="12" r="10"/><circle cx="12" cy="8" r="3"/><path d="M6.5 19a6 6 0 0 1 11 0"/> }
                  @case ('id-card') { <rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.8-1.5 5.2-1.5 6 0M14 10h4M14 14h4"/> }
                  @default { <circle cx="12" cy="8" r="3"/><path d="M5 20a7 7 0 0 1 14 0"/> }
                }
              </svg>
              <span>Profile</span>
            </a>
            <a href="#" class="tw:flex tw:items-center tw:gap-2 tw:rounded-lg tw:px-3 tw:py-2 tw:text-sm tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800 tw:dark:focus-visible:bg-slate-800" role="menuitem">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true">
                @switch (dropdownConfig.logoutIcon || 'log-out') {
                  @case ('door-open') { <path d="M13 4h7v16h-7"/><path d="M3 12h11m-4-4 4 4-4 4"/><path d="M13 4 7 6v12l6 2"/> }
                  @case ('arrow-right-from-line') { <path d="M3 12h12m-4-4 4 4-4 4M21 5v14"/> }
                  @default { <path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/> }
                }
              </svg>
              <span>Logout</span>
            </a>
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

  menuOpen = false;

  constructor(readonly templates: BeeTemplateEngine) {}

  get avatarConfig() { return this.templates.headerElementConfig('user-avatar'); }
  get identityAvatarConfig() { return this.templates.headerElementConfig('user-avatar-identity'); }
  get simpleDropdownConfig() { return this.templates.headerElementConfig('user-dropdown'); }
  get slideDropdownConfig() { return this.templates.headerElementConfig('user-dropdown-slide'); }
  get dropdownConfig() { return this.slideDropdownConfig ?? this.simpleDropdownConfig; }

  get dropdownPanelClasses(): string {
    if (this.slideDropdownConfig) {
      const closed = 'tw:pointer-events-none tw:invisible tw:translate-x-4 tw:opacity-0';
      const open = 'tw:pointer-events-auto tw:visible tw:translate-x-0 tw:opacity-100';
      return [this.menuOpen ? open : closed, 'tw:right-0 tw:top-full tw:transition-[opacity,transform,visibility] tw:duration-300 tw:ease-out', this.dropdownConfig?.classes ?? ''].filter(Boolean).join(' ');
    }
    return [
      this.menuOpen
        ? 'tw:pointer-events-auto tw:visible tw:right-0 tw:top-full tw:transition-none'
        : 'tw:pointer-events-none tw:invisible tw:right-0 tw:top-full tw:transition-none',
      this.dropdownConfig?.classes ?? '',
    ].filter(Boolean).join(' ');
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }
}
