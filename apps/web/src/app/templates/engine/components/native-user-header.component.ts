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
        @if (templates.headerElementConfig('user-avatar').visible) {
          <button
            type="button"
            class="tw:flex tw:size-10 tw:items-center tw:justify-center tw:rounded-full tw:bg-slate-200 tw:text-sm tw:font-semibold tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-300 tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-blue-600 tw:dark:bg-slate-700 tw:dark:text-slate-100 tw:dark:hover:bg-slate-600"
            [ngClass]="templates.headerElementConfig('user-avatar').classes"
            aria-label="Open user menu"
            aria-haspopup="menu"
            [attr.aria-expanded]="menuOpen"
            (click)="toggleMenu()"
          >
            {{ initials }}
          </button>
          @if (menuOpen) {
            <nav class="tw:absolute tw:right-0 tw:z-50 tw:mt-2 tw:w-48 tw:overflow-hidden tw:rounded-xl tw:border tw:border-slate-200 tw:bg-white tw:p-1 tw:shadow-lg tw:dark:border-slate-700 tw:dark:bg-slate-900" aria-label="User menu" role="menu">
              <a href="/dashboard/profile" class="tw:block tw:rounded-lg tw:px-3 tw:py-2 tw:text-sm tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800 tw:dark:focus-visible:bg-slate-800" role="menuitem">Profile</a>
              <a href="#" class="tw:block tw:rounded-lg tw:px-3 tw:py-2 tw:text-sm tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800 tw:dark:focus-visible:bg-slate-800" role="menuitem">Logout</a>
            </nav>
          }
        }
      </div>
    </header>
  `,
})
export class BeeNativeUserHeaderComponent {
  @Input() initials = 'U';
  menuOpen = false;
  constructor(readonly templates: BeeTemplateEngine) {}
  toggleMenu(): void { this.menuOpen = !this.menuOpen; }
}
