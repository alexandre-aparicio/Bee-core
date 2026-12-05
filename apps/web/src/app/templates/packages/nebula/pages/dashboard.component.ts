import { ChangeDetectionStrategy, Component, ElementRef, HostListener, Input, OnInit } from '@angular/core';
import type { AppComponent } from '../../../../app.component';
import { FormsModule } from '@angular/forms';
import { BeeNebulaSidebarComponent } from '../components/sidebar/sidebar.component';
import { BeeNebulaProfileComponent } from './profile/profile.component';
import { BeeNebulaAccountSettingsComponent } from './account-settings/account-settings.component';
import { BeeNebulaActivityComponent } from './activity/activity.component';
import { BeeProfileService } from '../../../../profile/profile.service';
import { BeeProfileController } from '../../../core/profile/profile-controller';

type NebulaNotification = {
  id: string;
  title: string;
  message: string;
  category: string;
  priority: string;
  readAt: string | Date | null;
  createdAt: string | Date;
  action?: { label: string; route: string };
};

@Component({
  selector: 'bee-template-nebula-page',
  standalone: true,
  imports: [FormsModule, BeeNebulaSidebarComponent, BeeNebulaProfileComponent, BeeNebulaAccountSettingsComponent, BeeNebulaActivityComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: [
    '../components/user-dropdown/dropdowns.css',
    '../components/user-dropdown/notifications.css',
  ],
  templateUrl: './dashboard.component.html'
})
export class BeeNebulaPageComponent extends BeeProfileController implements OnInit {
  @Input({ required: true }) vm!: AppComponent;
  menuOpen = false;
  sidebarCollapsed = false;
  notificationsOpen = false;
  notifications: NebulaNotification[] = [];
  notificationSearch = '';
  unreadCount = 0;
  notificationsLoading = false;
  notificationsError = '';
  constructor(private readonly element: ElementRef<HTMLElement>, profileService: BeeProfileService) {
    super(profileService);
  }

  protected get profileVm(): AppComponent { return this.vm; }

  toggleSidebar(): void { this.sidebarCollapsed = !this.sidebarCollapsed; }

  ngOnInit(): void {
    void this.loadAccountIdentity();
    void this.refreshUnreadCount();
  }

  private async refreshUnreadCount(): Promise<void> {
    const token = this.vm?.auth?.accessToken || '';
    if (!token) return;
    try {
      const response = await fetch('/api/notifications/unread-count', { headers: { authorization: 'Bearer ' + token } });
      if (!response.ok) return;
      const result = await response.json();
      this.unreadCount = Number(result.count) || 0;
    } catch { /* Notification badge is non-critical to the dashboard. */ }
  }

  async loadNotifications(): Promise<void> {
    const token = this.vm?.auth?.accessToken || '';
    if (!token) return;
    this.notificationsLoading = true;
    this.notificationsError = '';
    try {
      const [listResponse, countResponse] = await Promise.all([
        fetch('/api/notifications?limit=30', { cache: 'no-store', headers: { authorization: 'Bearer ' + token } }),
        fetch('/api/notifications/unread-count', { cache: 'no-store', headers: { authorization: 'Bearer ' + token } })
      ]);
      if (!listResponse.ok || !countResponse.ok) throw new Error('Notifications are unavailable');
      const list = await listResponse.json();
      const count = await countResponse.json();
      this.notifications = Array.isArray(list.notifications) ? list.notifications : [];
      this.unreadCount = Number(count.count) || 0;
    } catch {
      this.notificationsError = 'Unable to load notifications. Please try again.';
    } finally {
      this.notificationsLoading = false;
    }
  }

  get notificationsDate(): string {
    return new Intl.DateTimeFormat(undefined, { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date());
  }

  get filteredNotifications(): NebulaNotification[] {
    const query = this.notificationSearch.trim().toLocaleLowerCase();
    if (!query) return this.notifications;
    return this.notifications.filter(item => [item.title, item.message, item.category].some(value => value.toLocaleLowerCase().includes(query)));
  }

  toggleNotifications(): void {
    this.menuOpen = false;
    this.notificationsOpen = !this.notificationsOpen;
    if (this.notificationsOpen) {
      this.notificationSearch = '';
      void this.loadNotifications();
    }
  }

  closeNotifications(): void { this.notificationsOpen = false; }

  async markAllNotifications(): Promise<void> {
    const token = this.vm?.auth?.accessToken || '';
    if (!token || this.unreadCount === 0) return;
    try {
      const response = await fetch('/api/notifications/read-all', { method: 'PATCH', headers: { authorization: 'Bearer ' + token } });
      if (!response.ok) throw new Error('Could not mark notifications as read');
      const now = new Date().toISOString();
      this.notifications = this.notifications.map(item => ({ ...item, readAt: item.readAt || now }));
      this.unreadCount = 0;
    } catch {
      this.notificationsError = 'Could not mark notifications as read.';
    }
  }

  async openNotification(item: NebulaNotification): Promise<void> {
    const token = this.vm?.auth?.accessToken || '';
    if (!item.readAt && token) {
      try {
        const response = await fetch('/api/notifications/' + encodeURIComponent(item.id) + '/read', { method: 'PATCH', headers: { authorization: 'Bearer ' + token } });
        if (response.ok) this.unreadCount = Math.max(0, this.unreadCount - 1);
      } catch { /* Opening the notification must not be blocked by read tracking. */ }
    }
    this.notificationsOpen = false;
    if (item.action?.route) window.location.assign(item.action.route);
  }

  notificationTime(value: string | Date): string {
    const timestamp = new Date(value).getTime();
    if (!Number.isFinite(timestamp)) return '';
    const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return minutes + (minutes === 1 ? ' minute ago' : ' minutes ago');
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + (hours === 1 ? ' hour ago' : ' hours ago');
    const days = Math.floor(hours / 24);
    return days + (days === 1 ? ' day ago' : ' days ago');
  }

  viewAllActivity(): void {
    this.notificationsOpen = false;
    this.vm.navigateSection('activity');
  }

  get currentPage(): string {
    if (this.vm.path === '/dashboard/account-settings') return 'account-settings';
    if (this.vm.path === '/dashboard/activity') return 'activity';
    return 'dashboard';
  }

  toggleMenu(): void { this.notificationsOpen = false; this.menuOpen = !this.menuOpen; }
  openProfile(): void { this.menuOpen = false; this.vm.navigateSection('profile'); }
  openAccountSettings(): void { this.menuOpen = false; this.vm.navigateSection('account-settings'); }
  openActivity(): void { this.menuOpen = false; this.vm.navigateSection('activity'); }
  signOut(): void { this.menuOpen = false; void this.vm.logout(); }

  @HostListener('document:click', ['$event'])
  closeOnOutsideClick(event: MouseEvent): void {
    if (this.menuOpen && !this.element.nativeElement.contains(event.target as Node)) this.menuOpen = false;
    if (this.notificationsOpen && !this.element.nativeElement.contains(event.target as Node)) this.notificationsOpen = false;
  }

  @HostListener('document:keydown.escape')
  closeOnEscape(): void { this.menuOpen = false; this.notificationsOpen = false; }
}
