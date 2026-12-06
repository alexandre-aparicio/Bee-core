import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { BeeIconComponent } from '../../../core/icons/bee-icon.component';

@Component({
  selector: 'bee-native-notification-bell',
  standalone: true,
  imports: [BeeIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" data-notification-trigger
      class="tw:relative tw:inline-flex tw:size-9 tw:shrink-0 tw:cursor-pointer tw:items-center tw:justify-center tw:border-0 tw:bg-transparent tw:p-0 tw:text-slate-600 hover:tw:text-slate-950 focus-visible:tw:rounded-sm focus-visible:tw:outline-2 focus-visible:tw:outline-offset-2 focus-visible:tw:outline-blue-600 tw:dark:text-slate-300 tw:dark:hover:text-white"
      [attr.aria-label]="unreadCount ? 'Notifications, ' + unreadCount + ' unread' : 'Notifications'"
      [attr.aria-expanded]="open" aria-haspopup="dialog"
      (click)="toggleRequested.emit()">
      <bee-icon name="notifications" size="20px" aria-hidden="true"></bee-icon>
      @if (unreadCount > 0) {
        <span class="tw:absolute tw:right-0 tw:top-0 tw:inline-flex tw:min-w-4 tw:items-center tw:justify-center tw:rounded-full tw:px-1 tw:text-[10px] tw:font-semibold"
          aria-hidden="true">{{ unreadCount > 99 ? '99+' : unreadCount }}</span>
      }
    </button>
  `
})
export class BeeNativeNotificationBellComponent {
  @Input() unreadCount = 0;
  @Input() open = false;
  @Output() toggleRequested = new EventEmitter<void>();
}
