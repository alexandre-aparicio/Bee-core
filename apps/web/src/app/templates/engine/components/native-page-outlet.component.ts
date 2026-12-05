import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import type { BeeNativeTemplatePageId } from '../native-page.registry';

@Component({
  selector: 'bee-native-page-outlet',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pageId === 'profile') {
      <section class="tw:w-full" aria-label="Profile"></section>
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
