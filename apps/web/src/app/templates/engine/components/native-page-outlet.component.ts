import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import type { BeeNativeTemplatePageId } from '../native-page.registry';
import { nativeTemplatePageForId } from '../native-page.registry';
import { DEFAULT_PROFILE_CONFIG } from '../profile-config.types';
import type { BeeTemplateProfileConfig, BeeNativeProfileFormVariant } from '../profile-config.types';
import { PROFILE_CONFIGS } from '../../packages';
import type { BeeTemplatePageHeaderConfig } from '../page-header-config.types';
import { DEFAULT_PAGE_HEADER_CONFIG } from '../page-header-config.types';
import { BeeNativePageHeaderComponent } from './native-page-header.component';
import { BeeNativeProfileComponent, type BeeNativeProfileFormMode } from './native-profile.component';

@Component({
  selector: 'bee-native-page-outlet',
  standalone: true,
  imports: [BeeNativePageHeaderComponent, BeeNativeProfileComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (page) {
      <main class="tw:mx-auto tw:w-full tw:max-w-7xl tw:px-4 tw:py-8 sm:tw:px-6 lg:tw:px-8">
        <section class="bee-native-page-shell tw:min-w-0 tw:rounded-xl tw:border tw:border-[var(--bee-border)] tw:bg-[var(--bee-surface-raised)] tw:p-5 tw:shadow-sm">
          <bee-native-page-header [page]="page" [config]="headerConfig" />
          @if (pageId === 'profile') {
            <bee-native-profile [accessToken]="accessToken" [workspaceName]="workspaceName" [workspaceRole]="workspaceRole" [mode]="profileMode" />
          } @else if (pageId === 'account-settings') {
            <section class="tw:w-full" aria-label="Account settings content"></section>
          } @else if (pageId === 'activity-log') {
            <section class="tw:w-full" aria-label="Activity log content"></section>
          }
        </section>
      </main>
    }
  `,
})
export class BeeNativePageOutletComponent {
  @Input() pageId: BeeNativeTemplatePageId | null = null;
  @Input() templateId: string | null = null;
  @Input() headerConfig: BeeTemplatePageHeaderConfig = DEFAULT_PAGE_HEADER_CONFIG;
  @Input() accessToken = '';
  @Input() workspaceName = '';
  @Input() workspaceRole = '';

  get profileConfig(): BeeTemplateProfileConfig {
    return (this.templateId && PROFILE_CONFIGS[this.templateId]) || DEFAULT_PROFILE_CONFIG;
  }

  get profileElement(): BeeNativeProfileFormVariant {
    return this.profileConfig.elements.personal;
  }

  get profileMode(): BeeNativeProfileFormMode {
    return this.profileElement === 'form-user-profile-modal' ? 'modal' : 'form';
  }

  get page() {
    return nativeTemplatePageForId(this.pageId);
  }
}
