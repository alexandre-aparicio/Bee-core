import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { BeeTranslatePipe } from '../../../i18n/bee-translate.pipe';
import type { BeeNativeTemplatePageId } from '../native-page.registry';

@Component({
  selector: 'bee-native-page-outlet',
  standalone: true,
  imports: [BeeTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pageId === 'profile') {
      <main class="tw:mx-auto tw:w-full tw:max-w-7xl tw:px-4 tw:py-8 sm:tw:px-6 lg:tw:px-8">
        <header class="tw:mb-8 tw:flex tw:flex-col tw:gap-3">
          <nav class="tw:flex tw:items-center tw:gap-2 tw:text-sm tw:text-slate-500" [attr.aria-label]="'profile.breadcrumb.label' | beeT">
            <span>{{ 'profile.breadcrumb.dashboard' | beeT }}</span>
            <span class="tw:text-slate-300" aria-hidden="true">/</span>
            <span class="tw:font-medium tw:text-slate-700" aria-current="page">{{ 'profile.breadcrumb.settings' | beeT }}</span>
          </nav>
          <div class="tw:space-y-2">
            <h1 class="tw:text-3xl tw:font-semibold tw:tracking-tight tw:text-slate-900">{{ 'profile.page.title' | beeT }}</h1>
            <p class="tw:max-w-2xl tw:text-sm tw:leading-6 tw:text-slate-600">{{ 'profile.page.subtitle' | beeT }}</p>
          </div>
        </header>
      </main>
    } @else if (pageId === 'account-settings') {
      <section class="tw:w-full" aria-label="Account Setting"></section>
    } @else if (pageId === 'activity-log') {
      <section class="tw:w-full" aria-label="Activity Log"></section>
    }
  `,
})
export class BeeNativePageOutletComponent {
  @Input() pageId: BeeNativeTemplatePageId | null = null;
}
