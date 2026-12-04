import { ChangeDetectionStrategy, Component, Input, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BeeIconComponent } from '../../../../core/icons/bee-icon.component';
import { BeeNotificationCenterComponent } from '../../../../notifications/notification-center.component';
import type { DashboardTemplateContext } from '../../../core/dashboard-template-context';

/**
 * Paper's dashboard header is deliberately package-owned.
 * Its layout and utility classes follow docs/uno.html; Core only supplies state/actions.
 */
@Component({
  selector: 'bee-paper-dashboard-header',
  standalone: true,
  imports: [FormsModule, BeeIconComponent, BeeNotificationCenterComponent],
  template: `
    <div class="paper-uno-header-scope" data-layout="main-layout" [class.dark]="vm.dashboardThemeMode() === 'dark'">
      <header class="app-header transition-content sticky top-0 z-20 flex h-16.25 shrink-0 items-center justify-between border-b border-gray-200 bg-white/80 px-(--margin-x) backdrop-blur-sm backdrop-saturate-150 dark:border-dark-600 dark:bg-dark-900/80">
        <div class="flex min-w-0 items-center gap-3">
          <button type="button"
            class="active sidebar-toggle-btn cursor-pointer flex size-9 shrink-0 flex-col items-center justify-center gap-1 rounded-full text-primary-600 outline-hidden transition-colors hover:bg-gray-300/20 focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400 dark:hover:bg-dark-300/10"
            [attr.aria-label]="vm.t('nav.toggleNavigation')"
            [attr.aria-expanded]="vm.menuOpen"
            (click)="vm.toggleMenu()">
            <span class="block h-0.5 w-4 rounded-full bg-current"></span>
            <span class="block h-0.5 w-4 rounded-full bg-current"></span>
            <span class="block h-0.5 w-4 rounded-full bg-current"></span>
          </button>
          <div class="min-w-0">
            <p class="truncate text-sm-plus font-medium tracking-wide text-gray-800 dark:text-dark-100">{{ vm.sectionTitle }}</p>
            <p class="hidden truncate text-tiny-plus text-gray-400 dark:text-dark-300 sm:block">{{ vm.activeCompanyName }}</p>
          </div>
        </div>

        <div class="flex shrink-0 items-center gap-1 sm:gap-2">
          <label class="bee-dash-company-switcher hidden items-center gap-2 sm:flex">
            <span class="sr-only">Workspace</span>
            <select class="h-8 max-w-64 rounded-full border border-gray-200 bg-white px-3 text-xs-plus text-gray-700 outline-hidden transition-colors hover:border-gray-400 focus:border-primary-500 dark:border-dark-500 dark:bg-dark-800 dark:text-dark-100 dark:hover:border-dark-400"
              aria-label="Active workspace"
              [ngModel]="vm.activeCompanyId"
              (ngModelChange)="vm.switchCompany($event)"
              [disabled]="vm.companyBusy">
              @for (company of vm.companies; track company.id) {
                <option [value]="company.id">{{ company.name }}</option>
              }
            </select>
          </label>

          <bee-notification-center [accessToken]="vm.auth?.accessToken || ''" [tenantId]="vm.activeCompanyId"></bee-notification-center>

          <button type="button"
            class="bee-dash-theme-toggle header-icon-button btn-base btn relative size-9 shrink-0 rounded-full p-0 text-gray-700 transition-colors hover:bg-gray-300/20 focus:bg-gray-300/20 focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-dark-200 dark:hover:bg-dark-300/10 dark:focus:bg-dark-300/10"
            [attr.aria-label]="vm.dashboardThemeMode() === 'dark' ? vm.t('dashboard.lightMode') : vm.t('dashboard.darkMode')"
            [attr.title]="vm.dashboardThemeMode() === 'dark' ? vm.t('dashboard.lightMode') : vm.t('dashboard.darkMode')"
            (click)="vm.toggleDashboardThemeMode()">
            <bee-icon [name]="vm.dashboardThemeMode() === 'dark' ? 'light' : 'dark'" size="18px"></bee-icon>
          </button>

          <div class="relative ml-1 flex items-center">
            <button type="button"
              class="btn-base btn relative size-9 shrink-0 rounded-full border border-gray-200 bg-white p-0 text-primary-600 transition-colors hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-primary-500 dark:border-dark-500 dark:bg-dark-800 dark:text-primary-400 dark:hover:bg-dark-700"
              [attr.aria-label]="vm.t('profile.menu')"
              [attr.aria-expanded]="vm.userMenuOpen"
              (click)="vm.toggleUserMenu()">
              <span class="text-xs font-semibold">{{ vm.avatarInitials }}</span>
              <span class="absolute right-0 top-0 size-2.5 rounded-full border-2 border-white bg-success dark:border-dark-800"></span>
            </button>
            @if (vm.userMenuOpen) {
              <div class="absolute right-0 top-full z-50 mt-2 flex w-56 flex-col rounded-lg border border-gray-200 bg-white p-1.5 shadow-xl dark:border-dark-600 dark:bg-dark-800">
                <div class="border-b border-gray-100 px-3 py-2 dark:border-dark-600">
                  <p class="truncate text-xs-plus font-semibold text-gray-800 dark:text-dark-100">{{ vm.firstName }}</p>
                  <p class="truncate text-tiny-plus text-gray-400 dark:text-dark-300">{{ vm.activeCompanyName }}</p>
                </div>
                <button type="button" class="flex items-center gap-2 rounded-md px-3 py-2 text-left text-xs-plus text-gray-700 hover:bg-gray-100 dark:text-dark-100 dark:hover:bg-dark-700"
                  (click)="vm.navigateSection('profile'); vm.toggleUserMenu()">
                  <bee-icon name="users" size="16px"></bee-icon>{{ vm.t('profile.profile') }}
                </button>
                <button type="button" disabled class="flex items-center gap-2 rounded-md px-3 py-2 text-left text-xs-plus text-gray-400">
                  {{ vm.t('profile.account') }}
                </button>
                <button type="button" disabled class="flex items-center gap-2 rounded-md px-3 py-2 text-left text-xs-plus text-gray-400">
                  {{ vm.t('profile.preferences') }}
                </button>
                <div class="my-1 border-t border-gray-100 dark:border-dark-600"></div>
                <button type="button" class="flex items-center gap-2 rounded-md px-3 py-2 text-left text-xs-plus text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                  (click)="vm.logout()">
                  <bee-icon name="logout" size="16px"></bee-icon>{{ vm.t('profile.logout') }}
                </button>
              </div>
            }
          </div>
        </div>
      </header>
    </div>
  `,
  styleUrls: ["../../../../../../vendor/paper-uno.css"],
  encapsulation: ViewEncapsulation.Emulated,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class BeePaperDashboardHeaderComponent {
  @Input({ required: true }) vm!: DashboardTemplateContext;
}
