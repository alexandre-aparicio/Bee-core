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
        @if (avatarConfig || roleConfig || nameConfig) {
          <button
            type="button"
            class="tw:flex tw:items-center tw:gap-3 tw:border-0 tw:bg-transparent tw:p-0 tw:text-left tw:shadow-none tw:outline-none tw:transition-colors tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-blue-600"
            aria-label="Open user menu"
            aria-haspopup="menu"
            [attr.aria-expanded]="menuOpen"
            (click)="toggleMenu()"
          >
            @if (avatarConfig) {
              <span
                class="tw:flex tw:size-10 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-full tw:bg-slate-200 tw:text-sm tw:font-semibold tw:text-slate-700 tw:dark:bg-slate-700 tw:dark:text-slate-100"
                [ngClass]="avatarConfig.classes"
              >{{ initials }}</span>
            }
            @if (roleConfig || nameConfig) {
              <span class="tw:flex tw:min-w-0 tw:flex-col tw:items-start tw:justify-center tw:gap-0.5">
                @if (roleConfig) {
                  <span class="tw:text-[11px] tw:font-medium tw:uppercase tw:tracking-wide tw:text-slate-500 tw:dark:text-slate-400" [ngClass]="roleConfig.classes">{{ userRole }}</span>
                }
                @if (nameConfig) {
                  <span class="tw:max-w-48 tw:truncate tw:text-sm tw:font-semibold tw:text-slate-800 tw:dark:text-slate-100" [ngClass]="nameConfig.classes">{{ userName }}</span>
                }
              </span>
            }
          </button>
        }
        @if (dropdownConfig) {
          <nav
            class="tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-48 tw:origin-top-right tw:overflow-hidden tw:rounded-xl tw:border tw:border-slate-200 tw:bg-white tw:p-1 tw:shadow-xl tw:dark:border-slate-700 tw:dark:bg-slate-900 [ngClass]="dropdownMotionClasses""
            [ngClass]="dropdownPanelClasses"
            [attr.aria-hidden]="!menuOpen"
            [attr.inert]="menuOpen ? null : ''"
            aria-label="User menu"
            role="menu"
          >
            <a href="/dashboard/profile" class="tw:block tw:rounded-lg tw:px-3 tw:py-2 tw:text-sm tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800 tw:dark:focus-visible:bg-slate-800" role="menuitem">Profile</a>
            <a href="#" class="tw:block tw:rounded-lg tw:px-3 tw:py-2 tw:text-sm tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800 tw:dark:focus-visible:bg-slate-800" role="menuitem">Logout</a>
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
  get roleConfig() { return this.templates.headerElementConfig('user-role'); }
  get nameConfig() { return this.templates.headerElementConfig('user-name'); }
  get dropdownConfig() { return this.templates.headerElementConfig('user-dropdown'); }

  get dropdownPanelClasses(): string {
    if (this.dropdownConfig?.placement === 'right') {
      const closed = 'tw:pointer-events-none tw:invisible tw:translate-x-4 tw:opacity-0';
      const open = 'tw:pointer-events-auto tw:visible tw:translate-x-0 tw:opacity-100';
      return [this.menuOpen ? open : closed, 'tw:right-0 tw:top-full'].join(' ');
    }
    return this.menuOpen
      ? 'tw:pointer-events-auto tw:visible tw:right-0 tw:top-full'
      : 'tw:pointer-events-none tw:invisible tw:right-0 tw:top-full';
  }

  get dropdownMotionClasses(): string {
    return this.dropdownConfig?.placement === 'right'
      ? 'tw:transition-[opacity,transform,visibility] tw:duration-300 tw:ease-out'
      : 'tw:transition-none';
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }
}
