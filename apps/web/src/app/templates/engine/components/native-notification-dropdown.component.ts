import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, SimpleChanges } from '@angular/core';
import { DatePipe } from '@angular/common';
import { BeeTranslatePipe } from '../../../i18n/bee-translate.pipe';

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

interface NotificationRequestContext {
  controller: AbortController;
  generation: number;
  accessToken: string;
  tenantId: string;
}

@Component({
  selector: 'bee-native-notification-dropdown',
  standalone: true,
  imports: [DatePipe, BeeTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open) {
      <section class="tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-[min(22rem,calc(100vw-2rem))] tw:overflow-hidden tw:rounded-lg tw:border tw:border-slate-200 tw:bg-white tw:text-slate-800 tw:shadow-lg tw:dark:border-slate-700 tw:dark:bg-slate-900 tw:dark:text-slate-100"
        role="dialog" aria-label="Notifications">
        <header class="tw:flex tw:items-center tw:justify-between tw:gap-3 tw:border-b tw:border-slate-200 tw:px-4 tw:py-3 tw:dark:border-slate-700">
          <h2 class="tw:text-sm tw:font-semibold">{{ 'notifications:title' | beeT }}</h2>
          <div class="tw:flex tw:items-center tw:gap-3">
            <button type="button" class="tw:text-xs tw:font-medium tw:text-slate-600 hover:tw:text-slate-950 focus-visible:tw:rounded-sm focus-visible:tw:outline-2 focus-visible:tw:outline-offset-2 focus-visible:tw:outline-blue-600 tw:disabled:cursor-not-allowed tw:disabled:opacity-50 tw:dark:text-slate-300 tw:dark:hover:text-white"
              (click)="load()" [disabled]="loading">{{ 'notifications:refresh' | beeT }}</button>
            @if (unreadCount > 0) {
              <button type="button" class="tw:text-xs tw:font-medium tw:text-slate-600 hover:tw:text-slate-950 focus-visible:tw:rounded-sm focus-visible:tw:outline-2 focus-visible:tw:outline-offset-2 focus-visible:tw:outline-blue-600 tw:disabled:cursor-not-allowed tw:disabled:opacity-50 tw:dark:text-slate-300 tw:dark:hover:text-white"
                (click)="markAllRead()" [disabled]="loading || markingAll">{{ 'notifications:markAllRead' | beeT }}</button>
            }
          </div>
        </header>
        @if (error) {
          <p class="tw:px-4 tw:py-2 tw:text-xs tw:text-red-700 tw:dark:text-red-300" role="alert">{{ error | beeT }}</p>
        }
        @if (loading && notifications.length === 0) {
          <p class="tw:px-4 tw:py-8 tw:text-center tw:text-sm tw:text-slate-500">{{ 'notifications:loading' | beeT }}</p>
        } @else if (notifications.length) {
          <ul class="tw:flex tw:max-h-96 tw:flex-col tw:gap-2 tw:overflow-y-auto tw:bg-slate-50 tw:p-2 tw:dark:bg-slate-950">
            @for (notification of notifications; track notification.id) {
              <li class="tw:overflow-hidden tw:rounded-xl tw:border tw:border-slate-200 tw:bg-white tw:shadow-sm tw:dark:border-slate-700 tw:dark:bg-slate-900">
                <div class="tw:flex tw:items-start tw:gap-2 tw:px-3 tw:py-3" [class.tw:bg-slate-50]="!notification.readAt" [class.tw:dark:bg-slate-800/60]="!notification.readAt">
                  <button type="button" class="tw:flex tw:min-w-0 tw:flex-1 tw:gap-3 tw:rounded-lg tw:p-1 tw:text-left tw:transition-colors hover:tw:bg-slate-50 tw:dark:hover:tw:bg-slate-800/70 tw:focus-visible:tw:rounded-sm tw:focus-visible:tw:outline-2 tw:focus-visible:tw:outline-offset-2 tw:focus-visible:tw:outline-blue-600"
                    (click)="openItem(notification)">
                    <span class="tw:mt-1 tw:size-2 tw:shrink-0 tw:rounded-full tw:bg-blue-600" [class.tw:invisible]="!!notification.readAt" aria-hidden="true"></span>
                    <span class="tw:min-w-0 tw:flex-1">
                      <span class="tw:block tw:text-sm tw:font-semibold">{{ notification.title }}</span>
                      <span class="tw:mt-1 tw:block tw:text-sm tw:font-normal tw:text-slate-600 tw:dark:text-slate-300">{{ notification.message }}</span>
                      <time class="tw:mt-2 tw:block tw:text-xs tw:text-slate-500"
                        [attr.datetime]="toIsoString(notification.createdAt)">{{ notification.createdAt | date:'short' }}</time>
                    </span>
                  </button>
                  @if (notification.action?.label) {
                    <button type="button" class="tw:shrink-0 tw:rounded-md tw:px-2 tw:py-1.5 tw:text-xs tw:font-medium tw:text-blue-700 hover:tw:bg-blue-50 focus-visible:tw:outline-2 focus-visible:tw:outline-offset-2 focus-visible:tw:outline-blue-600 tw:dark:text-blue-300 tw:dark:hover:tw:bg-blue-950"
                      (click)="openItem(notification)">{{ notification.action.label }}</button>
                  }
                </div>
              </li>
            }
          </ul>
          <li class="tw:px-2 tw:pb-1 tw:pt-1">
            <button type="button"
              class="tw:flex tw:w-full tw:items-center tw:justify-center tw:gap-2 tw:rounded-lg tw:border tw:border-slate-200 tw:bg-white tw:px-3 tw:py-2.5 tw:text-sm tw:font-semibold tw:text-blue-700 tw:transition-colors hover:tw:bg-blue-50 focus-visible:tw:outline-2 focus-visible:tw:outline-offset-2 focus-visible:tw:outline-blue-600 tw:dark:border-slate-700 tw:dark:bg-slate-900 tw:dark:text-blue-300 tw:dark:hover:tw:bg-slate-800"
              (click)="showAllRequested.emit('/dashboard/notifications')">{{ 'notifications:showAll' | beeT }}</button>
          </li>
          </ul>
        } @else if (!loading) {
          <div class="tw:px-4 tw:py-8 tw:text-center">
            <p class="tw:text-sm tw:font-medium">{{ 'notifications:empty' | beeT }}</p>
            <p class="tw:mt-1 tw:text-xs tw:text-slate-500">{{ 'notifications:emptyDescription' | beeT }}</p>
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
  @Output() showAllRequested = new EventEmitter<string>();

  notifications: BeeNativeNotification[] = [];
  unreadCount = 0;
  loading = false;
  markingAll = false;
  error = '';

  private socket?: WebSocket;
  private retry?: ReturnType<typeof setTimeout>;
  private retryAttempt = 0;
  private connecting = false;
  private reloadPending = false;
  private stopped = false;
  private generation = 0;
  private readonly requestControllers = new Set<AbortController>();
  private readonly knownNotificationIds = new Set<string>();

  constructor(
    private readonly elementRef: ElementRef<HTMLElement>,
    private readonly changeDetector: ChangeDetectorRef
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['accessToken'] || changes['tenantId']) {
      this.generation += 1;
      this.cancelRequests();
      this.closeSocket();
      this.retryAttempt = 0;
      this.connecting = false;
      this.reloadPending = false;
      this.stopped = false;
      this.loading = false;
      this.markingAll = false;
      this.notifications = [];
      this.knownNotificationIds.clear();
      this.unreadCount = 0;
      this.unreadCountChange.emit(0);
      this.error = '';

      if (this.accessToken) {
        void this.load();
        void this.connect();
      }
      this.changeDetector.markForCheck();
    } else if (changes['open'] && this.open && this.accessToken) {
      void this.load();
    }
  }

  ngOnDestroy(): void {
    this.generation += 1;
    this.stopped = true;
    this.cancelRequests();
    this.closeSocket();
  }

  private beginRequest(): NotificationRequestContext {
    const controller = new AbortController();
    this.requestControllers.add(controller);
    return {
      controller,
      generation: this.generation,
      accessToken: this.accessToken,
      tenantId: this.tenantId
    };
  }

  private isCurrent(context: NotificationRequestContext): boolean {
    return !context.controller.signal.aborted
      && context.generation === this.generation
      && context.accessToken === this.accessToken
      && context.tenantId === this.tenantId
      && !this.stopped;
  }

  private endRequest(context: NotificationRequestContext): void {
    this.requestControllers.delete(context.controller);
  }

  private cancelRequests(): void {
    for (const controller of this.requestControllers) controller.abort();
    this.requestControllers.clear();
  }

  private authHeaders(context: NotificationRequestContext): HeadersInit {
    return { authorization: 'Bearer ' + context.accessToken };
  }

  async load(): Promise<void> {
    if (!this.accessToken) return;
    if (this.loading) {
      this.reloadPending = true;
      return;
    }
    const context = this.beginRequest();
    this.loading = true;
    this.error = '';
    this.changeDetector.markForCheck();

    try {
      const headers = this.authHeaders(context);
      const [listResponse, countResponse] = await Promise.all([
        fetch('/api/notifications?limit=10', { headers, signal: context.controller.signal }),
        fetch('/api/notifications/unread-count', { headers, signal: context.controller.signal })
      ]);
      if (!listResponse.ok || !countResponse.ok) throw new Error('notifications:loadFailed');
      const [list, count] = await Promise.all([listResponse.json(), countResponse.json()]);
      if (!this.isCurrent(context)) return;

      this.notifications = Array.isArray(list.notifications) ? list.notifications.slice(0, 10) : [];
      this.knownNotificationIds.clear();
      for (const notification of this.notifications) this.knownNotificationIds.add(notification.id);
      this.unreadCount = Number(count.count) || 0;
      this.unreadCountChange.emit(this.unreadCount);
    } catch (error) {
      if (this.isCurrent(context) && !(error instanceof DOMException && error.name === 'AbortError')) {
        this.error = 'notifications:loadError';
      }
    } finally {
      this.endRequest(context);
      if (this.isCurrent(context)) {
        this.loading = false;
        this.changeDetector.markForCheck();
        if (this.reloadPending) {
          this.reloadPending = false;
          void this.load();
        }
      }
    }
  }

  async markAllRead(): Promise<void> {
    if (!this.accessToken || this.unreadCount === 0 || this.markingAll) return;
    const context = this.beginRequest();
    this.markingAll = true;
    this.error = '';

    try {
      const response = await fetch('/api/notifications/read-all', {
        method: 'PATCH',
        headers: this.authHeaders(context),
        signal: context.controller.signal
      });
      if (!response.ok) throw new Error('mark-all-failed');
      if (!this.isCurrent(context)) return;

      const now = new Date().toISOString();
      this.notifications = this.notifications.map(item => ({ ...item, readAt: item.readAt ?? now }));
      this.unreadCount = 0;
      this.unreadCountChange.emit(0);
    } catch (error) {
      if (this.isCurrent(context) && !(error instanceof DOMException && error.name === 'AbortError')) {
        this.error = 'notifications:markAllError';
      }
    } finally {
      this.endRequest(context);
      if (this.isCurrent(context)) {
        this.markingAll = false;
        this.changeDetector.markForCheck();
      }
    }
  }

  async openItem(notification: BeeNativeNotification): Promise<void> {
    if (!notification.readAt && !(await this.markRead(notification))) return;
    if (this.stopped) return;
    this.notificationSelected.emit(notification);
    this.closed.emit();
  }

  private async markRead(notification: BeeNativeNotification): Promise<boolean> {
    if (!this.accessToken) return false;
    if (notification.readAt) return true;
    const context = this.beginRequest();

    try {
      const response = await fetch('/api/notifications/' + encodeURIComponent(notification.id) + '/read', {
        method: 'PATCH',
        headers: this.authHeaders(context),
        signal: context.controller.signal
      });
      if (!response.ok) throw new Error('mark-read-failed');
      if (!this.isCurrent(context)) return false;

      const readAt = new Date().toISOString();
      this.notifications = this.notifications.map(item =>
        item.id === notification.id ? { ...item, readAt } : item
      );
      this.unreadCount = Math.max(0, this.unreadCount - 1);
      this.unreadCountChange.emit(this.unreadCount);
      return true;
    } catch (error) {
      if (this.isCurrent(context) && !(error instanceof DOMException && error.name === 'AbortError')) {
        this.error = 'notifications:markReadError';
      }
      return false;
    } finally {
      this.endRequest(context);
      if (this.isCurrent(context)) this.changeDetector.markForCheck();
    }
  }

  toIsoString(value: string | Date): string {
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toISOString();
  }

  private async connect(): Promise<void> {
    if (this.stopped || !this.accessToken || this.connecting || this.socket) return;
    const context = this.beginRequest();
    this.connecting = true;

    try {
      const response = await fetch('/api/notifications/realtime-ticket', {
        method: 'POST',
        headers: this.authHeaders(context),
        signal: context.controller.signal
      });
      if (!response.ok) throw new Error('realtime-ticket-failed');
      const data = await response.json();
      if (!this.isCurrent(context)) return;
      if (typeof data.ticket !== 'string' || !data.ticket) throw new Error('realtime-ticket-missing');

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(protocol + '//' + window.location.host + '/api/realtime?ticket=' + encodeURIComponent(data.ticket));
      this.socket = socket;
      socket.onopen = () => {
        if (this.socket === socket) {
          this.retryAttempt = 0;
          this.changeDetector.markForCheck();
        }
      };
      socket.onmessage = event => {
        if (this.socket !== socket || this.stopped) return;
        try {
          const message = JSON.parse(event.data);
          if (message.type !== 'notification:new') return;
          const id = typeof message.notification?.id === 'string' ? message.notification.id : '';
          if (id && this.knownNotificationIds.has(id)) return;
          if (id) this.knownNotificationIds.add(id);
          this.unreadCount += 1;
          this.unreadCountChange.emit(this.unreadCount);
          this.changeDetector.markForCheck();
          if (this.open) void this.load();
        } catch {
          // Ignore malformed realtime messages.
        }
      };
      socket.onclose = () => {
        if (this.socket === socket) {
          this.socket = undefined;
          this.scheduleRetry();
        }
      };
      socket.onerror = () => socket.close();
    } catch (error) {
      if (this.isCurrent(context) && !(error instanceof DOMException && error.name === 'AbortError')) {
        this.scheduleRetry();
      }
    } finally {
      this.endRequest(context);
      if (context.generation === this.generation) this.connecting = false;
    }
  }

  private scheduleRetry(): void {
    if (this.stopped || this.retry) return;
    const delay = Math.min(60_000, 5_000 * (2 ** this.retryAttempt));
    this.retryAttempt += 1;
    this.retry = setTimeout(() => {
      this.retry = undefined;
      void this.connect();
    }, delay);
  }

  private closeSocket(): void {
    if (this.retry) {
      clearTimeout(this.retry);
      this.retry = undefined;
    }
    if (this.socket) {
      this.socket.onclose = null;
      this.socket.onerror = null;
      this.socket.onmessage = null;
      this.socket.close(1000, 'Notification context changed');
      this.socket = undefined;
    }
  }

  @HostListener('document:click', ['$event'])
  closeOutside(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (this.open && target && !this.elementRef.nativeElement.contains(target) && !target.closest('[data-notification-trigger]')) {
      this.closed.emit();
    }
  }

  @HostListener('document:keydown.escape')
  closeEscape(): void {
    if (this.open) this.closed.emit();
  }
}
