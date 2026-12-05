import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { BeeTranslatePipe } from '../../../i18n/bee-translate.pipe';
import type { BeeNativeTemplatePageId } from '../native-page.registry';

export type BeePageHeaderTemplateId = 'aura' | 'obsidian' | null;

@Component({
  selector: 'bee-native-page-header-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="bee-native-page-header-container tw:mb-8 tw:flex tw:flex-col tw:gap-3" [class]="classes">
      <ng-content />
    </header>
  `,
})
export class BeeNativePageHeaderContainerComponent {
  @Input() classes = '';
}

@Component({
  selector: 'bee-native-page-breadcrumb',
  standalone: true,
  imports: [BeeTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="bee-native-page-breadcrumb tw:flex tw:items-center tw:gap-2 tw:text-sm tw:text-[var(--bee-text-muted)]"
      [attr.aria-label]="'page-header.breadcrumb.label' | beeT">
      @for (item of items; track item.labelKey; let last = $last) {
        @if (!last) {
          <span>{{ item.labelKey | beeT }}</span>
          <span class="tw:text-[var(--bee-border)]" aria-hidden="true">/</span>
        } @else {
          <span class="tw:font-medium tw:text-[var(--bee-text)]" aria-current="page">{{ item.labelKey | beeT }}</span>
        }
      }
    </nav>
  `,
})
export class BeeNativePageBreadcrumbComponent {
  @Input() items: ReadonlyArray<{ labelKey: string }> = [];
}

@Component({
  selector: 'bee-native-page-heading',
  standalone: true,
  imports: [BeeTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bee-native-page-heading tw:space-y-2">
      <h1 class="bee-native-page-title tw:text-3xl tw:font-semibold tw:tracking-tight tw:text-[var(--bee-text)]">{{ titleKey | beeT }}</h1>
      <p class="bee-native-page-description tw:max-w-2xl tw:text-sm tw:leading-6 tw:text-[var(--bee-text-muted)]">{{ descriptionKey | beeT }}</p>
    </div>
  `,
})
export class BeeNativePageHeadingComponent {
  @Input() titleKey = '';
  @Input() descriptionKey = '';
}

@Component({
  selector: 'bee-native-page-header',
  standalone: true,
  imports: [BeeNativePageHeaderContainerComponent, BeeNativePageBreadcrumbComponent, BeeNativePageHeadingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <bee-native-page-header-container [classes]="templateClasses.container">
      <bee-native-page-breadcrumb [items]="page.breadcrumb" />
      <bee-native-page-heading [titleKey]="page.titleKey" [descriptionKey]="page.descriptionKey" />
    </bee-native-page-header-container>
  `,
})
export class BeeNativePageHeaderComponent {
  @Input({ required: true }) page!: {
    titleKey: string;
    descriptionKey: string;
    breadcrumb: ReadonlyArray<{ labelKey: string }>;
  };
  @Input() templateId: BeePageHeaderTemplateId = null;

  get templateClasses(): { container: string } {
    const classes: Record<string, string> = {
      aura: 'bee-page-header--aura',
      obsidian: 'bee-page-header--obsidian',
    };
    return { container: classes[this.templateId ?? ''] ?? '' };
  }
}
