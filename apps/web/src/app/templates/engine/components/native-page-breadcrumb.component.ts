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
        class="tw:min-w-0 tw:text-sm tw:text-[var(--bee-text-muted)]"
        [attr.aria-label]="'page-header.breadcrumb.label' | beeT">
        <ol class="tw:flex tw:min-w-0 tw:flex-wrap tw:items-center tw:gap-2">
          @for (item of items; track $index; let last = $last) {
            <li class="tw:inline-flex tw:min-w-0 tw:items-center tw:gap-2">
              @if (last) {
                <span class="tw:font-medium tw:text-[var(--bee-text)]" aria-current="page">{{ item.labelKey | beeT }}</span>
              } @else {
                <span>{{ item.labelKey | beeT }}</span>
                <span class="tw:text-[var(--bee-border)]" aria-hidden="true">/</span>
              }
            </li>
          }
        </ol>
      </nav>
    }
  `,
})
export class BeeNativePageBreadcrumbComponent {
  @Input() items: ReadonlyArray<{ labelKey: string }> = [];
}
