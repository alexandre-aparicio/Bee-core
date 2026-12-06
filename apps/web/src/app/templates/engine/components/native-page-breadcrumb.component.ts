import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { BeeTranslatePipe } from '../../../i18n/bee-translate.pipe';

@Component({
  selector: 'bee-native-page-breadcrumb',
  standalone: true,
  imports: [BeeTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (items.length > 0) {
      <nav
        class="tw:flex tw:items-center tw:gap-2 tw:text-sm tw:text-[var(--bee-text-muted)]"
        [attr.aria-label]="'page-header.breadcrumb.label' | beeT">
        @for (item of items; track $index; let last = $last) {
          @if (!last) {
            <span>{{ item.labelKey | beeT }}</span>
            <span class="tw:text-[var(--bee-border)]" aria-hidden="true">/</span>
          } @else {
            <span class="tw:font-medium tw:text-[var(--bee-text)]" aria-current="page">{{ item.labelKey | beeT }}</span>
          }
        }
      </nav>
    }
  `,
})
export class BeeNativePageBreadcrumbComponent {
  @Input() items: ReadonlyArray<{ labelKey: string }> = [];
}
