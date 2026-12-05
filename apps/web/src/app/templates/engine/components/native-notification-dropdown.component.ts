import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { DatePipe } from '@angular/common';

export interface BeeNativeNotification {
  id: string;
  title: string;
  message: string;
  createdAt: string | Date;
  read: boolean;
  route?: string;
}

@Component({
  selector: 'bee-native-notification-dropdown',
  standalone: true,
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open) {
      <section class="tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-[min(22rem,calc(100vw-2rem))] tw:overflow-hidden tw:rounded-lg tw:border tw:border-slate-200 tw:bg-white tw:text-slate-800 tw:shadow-lg"
        role="dialog" aria-label="Notifications">
        <header class="tw:flex tw:items-center tw:justify-between tw:gap-3 tw:border-b tw:border-slate-200 tw:px-4 tw:py-3">
          <h2 class="tw:text-sm tw:font-semibold">Notifications</h2>
          @if (unreadCount > 0) {
            <button type="button" class="tw:text-xs tw:font-medium" (click)="markAllRead.emit()">Mark all as read</button>
          }
        </header>
        @if (notifications.length) {
          <ul class="tw:max-h-96 tw:overflow-y-auto">
            @for (notification of notifications; track notification.id) {
              <li class="tw:border-b tw:border-slate-100 last:tw:border-0">
                <button type="button" class="tw:flex tw:w-full tw:gap-3 tw:px-4 tw:py-3 tw:text-left"
                  [class.tw:bg-slate-50]="!notification.read"
                  (click)="notificationSelected.emit(notification)">
                  <span class="tw:mt-1 tw:size-2 tw:shrink-0 tw:rounded-full"
                    [class.tw:invisible]="notification.read" aria-hidden="true"></span>
                  <span class="tw:min-w-0 tw:flex-1">
                    <span class="tw:block tw:text-sm tw:font-semibold">{{ notification.title }}</span>
                    <span class="tw:mt-1 tw:block tw:text-sm tw:font-normal">{{ notification.message }}</span>
                    <time class="tw:mt-2 tw:block tw:text-xs tw:text-slate-500"
                      [attr.datetime]="toIsoString(notification.createdAt)">{{ notification.createdAt | date:'short' }}</time>
                  </span>
                </button>
              </li>
            }
          </ul>
        } @else {
          <div class="tw:px-4 tw:py-8 tw:text-center">
            <p class="tw:text-sm tw:font-medium">You're all caught up</p>
            <p class="tw:mt-1 tw:text-xs">New notifications will appear here.</p>
          </div>
        }
      </section>
    }
  `
})
export class BeeNativeNotificationDropdownComponent {
  @Input() open = false;
  @Input() notifications: ReadonlyArray<BeeNativeNotification> = [];
  @Output() closed = new EventEmitter<void>();
  @Output() markAllRead = new EventEmitter<void>();
  @Output() notificationSelected = new EventEmitter<BeeNativeNotification>();

  constructor(private readonly elementRef: ElementRef<HTMLElement>) {}

  get unreadCount(): number {
    return this.notifications.filter(notification => !notification.read).length;
  }

  toIsoString(value: string | Date): string {
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toISOString();
  }

  @HostListener('document:click', ['$event'])
  closeOutside(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (this.open && !this.elementRef.nativeElement.contains(target) && !target.closest('[data-notification-trigger]')) {
      this.closed.emit();
    }
  }

  @HostListener('document:keydown.escape')
  closeEscape(): void {
    if (this.open) this.closed.emit();
  }
}
