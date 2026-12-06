import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { BeeTranslatePipe } from '../../../i18n/bee-translate.pipe';

@Component({
  selector: 'bee-native-page-heading',
  standalone: true,
  imports: [BeeTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (titleKey || descriptionKey) {
      <div class="tw:min-w-0 tw:space-y-2">
        @if (titleKey) {
          <h1 class="tw:text-3xl tw:font-semibold tw:tracking-tight tw:text-[var(--bee-text)]">{{ titleKey | beeT }}</h1>
        }
        @if (descriptionKey) {
          <p class="tw:max-w-2xl tw:text-sm tw:leading-6 tw:text-[var(--bee-text-muted)]">{{ descriptionKey | beeT }}</p>
        }
      </div>
    }
  `,
})
export class BeeNativePageHeadingComponent {
  @Input() titleKey = '';
  @Input() descriptionKey = '';
}
