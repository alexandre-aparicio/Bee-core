import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'bee-css-template-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <header class="flex w-full items-center justify-end px-4 py-3 sm:px-6">
      <div class="relative">
        <button
          type="button"
          class="flex size-10 items-center justify-center rounded-full bg-slate-200 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
          aria-label="Open user menu"
          aria-haspopup="menu"
          [attr.aria-expanded]="menuOpen"
          (click)="toggleMenu()"
        >
          {{ initials }}
        </button>

        @if (menuOpen) {
          <nav
            class="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
            aria-label="User menu"
            role="menu"
          >
            <a
              href="/dashboard/profile"
              class="block rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:bg-slate-800"
              role="menuitem"
            >Profile</a>
            <a
              href="/logout"
              class="block rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:bg-slate-800"
              role="menuitem"
            >Logout</a>
          </nav>
        }
      </div>
    </header>
  `,
})
export class BeeCssTemplateHeaderComponent {
  @Input() initials = 'U';
  menuOpen = false;

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }
}
