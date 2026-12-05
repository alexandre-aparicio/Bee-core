import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { BeeDashboardProfileComponent } from '../../../profile/dashboard-profile.component';
import type { BeeNativeTemplatePageId } from '../native-page.registry';

@Component({
  selector: 'bee-native-page-outlet',
  standalone: true,
  imports: [BeeDashboardProfileComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (pageId === 'profile') {
      <bee-dashboard-profile
        [accessToken]="accessToken"
        [tenantId]="tenantId"
        [workspaceName]="workspaceName"
        [workspaceRole]="workspaceRole"
      />
    } @else if (pageId === 'account-settings') {
      <section class="tw:w-full" aria-label="Account Setting"></section>
    } @else if (pageId === 'activity-log') {
      <section class="tw:w-full" aria-label="Activity Log"></section>
    }
  `,
})
export class BeeNativePageOutletComponent {
  @Input() pageId: BeeNativeTemplatePageId | null = null;
  @Input() accessToken = '';
  @Input() tenantId = '';
  @Input() workspaceName = '';
  @Input() workspaceRole = '';
}
