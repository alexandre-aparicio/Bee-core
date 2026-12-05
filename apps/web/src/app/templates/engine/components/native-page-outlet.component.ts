import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import type { BeeNativeTemplatePageId } from '../native-page.registry';
import { nativeTemplatePageForId } from '../native-page.registry';
import { BeeNativePageHeaderComponent, type BeePageHeaderTemplateId } from './native-page-header.component';

@Component({
  selector: 'bee-native-page-outlet',
  standalone: true,
  imports: [BeeNativePageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (page) {
      <main class="tw:mx-auto tw:w-full tw:max-w-7xl tw:px-4 tw:py-8 sm:tw:px-6 lg:tw:px-8">
        <bee-native-page-header [page]="page" [templateId]="templateId" />
        @if (pageId === 'profile') {
          <section class="tw:w-full" aria-label="Profile content"></section>
        } @else if (pageId === 'account-settings') {
          <section class="tw:w-full" aria-label="Account settings content"></section>
        } @else if (pageId === 'activity-log') {
          <section class="tw:w-full" aria-label="Activity log content"></section>
        }
      </main>
    }
  `,
})
export class BeeNativePageOutletComponent {
  @Input() pageId: BeeNativeTemplatePageId | null = null;
  @Input() templateId: BeePageHeaderTemplateId = null;

  get page() {
    return nativeTemplatePageForId(this.pageId);
  }
}
