import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, SimpleChanges } from '@angular/core';
import { DatePipe } from '@angular/common';

export interface BeeNativeNotification {
  id: string;
  title: string;
  message: string;
  category: string;
  priority: string;
  readAt: string | Date | null;
  createdAt: string | Date;
  action?: { label: string; route: string };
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
          <div class="tw:flex tw:items-center tw:gap-3">
            <button type="button" class="tw:text-xs tw:font-medium" (click)="load()" [disabled]="loading">Refresh</button>
            @if (unreadCount > 0) {
              <button type="button" class="tw:text-xs tw:font-medium" (click)="markAllRead()" [disabled]="loading">Mark all as read</button>
            }
          </div>
        </header>
        @if (error) {
          <p class="tw:px-4 tw:py-2 tw:text-xs" role="alert">{{ error }}</p>
        }
        @if (loading && notifications.length === 0) {
          <p class="tw:px-4 tw:py-8 tw:text-center tw:text-sm">Loading notifications…</p>
        } @else if (notifications.length) {
          <ul class="tw:max-h-96 tw:overflow-y-auto">
            @for (notification of notifications; track notification.id) {
              <li class="tw:border-b tw:border-slate-100 last:tw:border-0">
                <button type="button" class="tw:flex tw:w-full tw:gap-3 tw:px-4 tw:py-3 tw:text-left"
                  [class.tw:bg-slate-50]="!notification.readAt"
                  (click)="openItem(notification)">
                  <span class="tw:mt-1 tw:size-2 tw:shrink-0 tw:rounded-full"
                    [class.tw:invisible]="!!notification.readAt" aria-hidden="true"></span>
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
        } @else if (!loading) {
          <div class="tw:px-4 tw:py-8 tw:text-center">
            <p class="tw:text-sm tw:font-medium">You're all caught up</p>
            <p class="tw:mt-1 tw:text-xs">New notifications will appear here.</p>
          </div>
        }
      </section>
    }
  `
})
export class BeeNativeNotificationDropdownComponent implements OnChanges, OnDestroy {
  @Input() open = false;
  @Input() accessToken = '';
  @Input() tenantId = '';
  @Output() closed = new EventEmitter<void>();
  @Output() unreadCountChange = new EventEmitter<number>();
  @Output() notificationSelected = new EventEmitter<BeeNativeNotification>();

  notifications: BeeNativeNotification[] = [];
  unreadCount = 0;
  loading = false;
  error = '';
  private socket?: WebSocket;
  private retry?: ReturnType<typeof setTimeout>;
  private stopped = false;

  constructor(private readonly elementRef: ElementRef<HTMLElement>, private readonly changeDetector: ChangeDetectorRef) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['accessToken'] || changes['tenantId']) {
      this.closeSocket();
      this.stopped = false;
      if (this.accessToken) {
        void this.load();
        void this.connect();
      } else {
        this.notifications = [];
        this.unreadCount = 0;
        this.unreadCountChange.emit(this.unreadCount);
      }
    } else if (changes['open'] && this.open && this.accessToken) {
      void this.load();
    }
  }

  ngOnDestroy(): void {
    this.stopped = true;
    this.closeSocket();
  }

  async load(): Promise<void> {
    if (!this.accessToken || this.loading) return;
    this.loading = true;
    this.error = '';
    try {
      const headers = { authorization: 'Bearer ' + this.accessToken };
      const [listResponse, countResponse] = await Promise.all([
        fetch('/api/notifications?limit=30', { headers }),
        fetch('/api/notifications/unread-count', { headers })
      ]);
      if (!listResponse.ok || !countResponse.ok) throw new Error('Notifications are unavailable');
      const [list, count] = await Promise.all([listResponse.json(), countResponse.json()]);
      this.notifications = Array.isArray(list.notifications) ? list.notifications : [];
      this.unreadCount = Number(count.count) || 0;
      this.unreadCountChange.emit(this.unreadCount);
    } catch {
      this.error = 'Unable to load notifications. Please refresh and try again.';
    } finally {
      this.loading = false;
      this.changeDetector.markForCheck();
    }
  }

  async markAllRead(): Promise<void> {
    if (!this.accessToken || this.unreadCount === 0) return;
    try {
      const response = await fetch('/api/notifications/read-all', {
        method: 'PATCH',
        headers: { authorization: 'Bearer ' + this.accessToken }
      });
      if (!response.ok) throw new Error('Mark all read failed');
      const now = new Date().toISOString();
      this.notifications = this.notifications.map(item => ({ ...item, readAt: item.readAt ?? now }));
      this.unreadCount = 0;
      this.unreadCountChange.emit(this.unreadCount);
      this.error = '';
    } catch {
      this.error = 'Could not mark notifications as read.';
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  async openItem(notification: BeeNativeNotification): Promise<void> {
    if (!notification.readAt) await this.markRead(notification);
    this.notificationSelected.emit(notification);
    this.closed.emit();
  }

  private async markRead(notification: BeeNativeNotification): Promise<void> {
    if (!this.accessToken || notification.readAt) return;
    try {
      const response = await fetch('/api/notifications/' + encodeURIComponent(notification.id) + '/read', {
        method: 'PATCH',
        headers: { authorization: 'Bearer ' + this.accessToken }
      });
      if (!response.ok) throw new Error('Mark read failed');
      const readAt = new Date().toISOString();
      this.notifications = this.notifications.map(item => item.id === notification.id ? { ...item, readAt } : item);
      this.unreadCount = Math.max(0, this.unreadCount - 1);
      this.unreadCountChange.emit(this.unreadCount);
    } catch {
      this.error = 'Could not mark this notification as read.';
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  toIsoString(value: string | Date): string {
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toISOString();
  }

  private async connect(): Promise<void> {
    if (this.stopped || !this.accessToken) return;
    try {
      const response = await fetch('/api/notifications/realtime-ticket', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + this.accessToken }
      });
      if (!response.ok) throw new Error('Realtime ticket request failed');
      const data = await response.json();
      if (typeof data.ticket !== 'string' || !data.ticket) throw new Error('Realtime ticket missing');
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(protocol + '//' + window.location.host + '/api/realtime?ticket=' + encodeURIComponent(data.ticket));
      this.socket = socket;
      socket.onmessage = event => {
        try {
          const message = JSON.parse(event.data);
          if (message.type === 'notification:new') {
            this.unreadCount += 1;
            this.unreadCountChange.emit(this.unreadCount);
            this.changeDetector.markForCheck();
            if (this.open) void this.load();
          }
        } catch { /* Ignore malformed realtime messages. */ }
      };
      socket.onclose = () => this.scheduleRetry();
      socket.onerror = () => socket.close();
    } catch {
      this.scheduleRetry();
    }
  }

  private scheduleRetry(): void {
    if (this.stopped || this.retry) return;
    this.retry = setTimeout(() => {
      this.retry = undefined;
      void this.connect();
    }, 5000);
  }

  private closeSocket(): void {
    if (this.retry) {
      clearTimeout(this.retry);
      this.retry = undefined;
    }
    if (this.socket) {
      this.socket.onclose = null;
      this.socket.close();
      this.socket = undefined;
    }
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
