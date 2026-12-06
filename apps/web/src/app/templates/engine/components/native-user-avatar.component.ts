import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'bee-native-user-avatar',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="tw:flex tw:items-center tw:gap-3 tw:border-0 tw:bg-transparent tw:p-0 tw:text-left tw:outline-none tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-[var(--bee-focus-ring)]"
      data-user-menu-trigger
      aria-label="Open user menu"
      aria-haspopup="menu"
      [attr.aria-expanded]="expanded"
      (click)="activate.emit()">
      <span
        class="tw:box-border tw:flex tw:size-10 tw:shrink-0 tw:items-center tw:justify-center tw:overflow-hidden tw:rounded-full tw:border-2 tw:border-[var(--bee-border)] tw:text-sm tw:font-extrabold"
        [ngClass]="[classes, colorClass]">
        @if (imageUrl) {
          <img
            class="tw:block tw:size-full tw:rounded-[inherit] tw:object-cover"
            [src]="imageUrl"
            [alt]="name">
        } @else {
          {{ initials }}
        }
      </span>
    </button>
  `,
})
export class BeeNativeUserAvatarComponent {
  @Input() initials = 'U';
  @Input() name = 'User';
  @Input() imageUrl = '';
  @Input() classes = '';
  @Input() colorClass = '';
  @Input() expanded = false;
  @Output() activate = new EventEmitter<void>();
}
