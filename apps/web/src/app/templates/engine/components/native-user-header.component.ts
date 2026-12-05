import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { BeeNativeHeaderFullscreenToggleComponent } from './native-header-fullscreen-toggle.component';
import { CommonModule } from '@angular/common';
import { BeeTemplateEngine } from '../../template-engine.service';
import type { BeeTemplateHeaderMenuItem } from '../header-config.types';

const BASE_USER_MENU_ITEMS: BeeTemplateHeaderMenuItem[] = [
  { id: 'profile', label: 'Profile', route: '/dashboard/profile', icon: 'circle-user' },
  { id: 'account-settings', label: 'Account Setting', route: '/dashboard/account-settings', icon: 'settings' },
  { id: 'activity-log', label: 'Activity Log', route: '/dashboard/activity-log', icon: 'activity' }
];

@Component({
  selector: 'bee-native-user-header',
  standalone: true,
  imports: [CommonModule, BeeNativeHeaderFullscreenToggleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="bee-native-user-header tw:flex tw:w-full tw:items-center tw:justify-end tw:px-0 tw:py-0">
      @if (fullscreenConfig) { <bee-native-header-fullscreen-toggle [classes]="fullscreenConfig.classes ?? ''"></bee-native-header-fullscreen-toggle> }
      <div class="tw:relative tw:flex tw:w-[160px] tw:shrink-0 tw:items-center tw:justify-start tw:gap-4">
        @if (avatarConfig) {
          <button type="button" class="tw:flex tw:items-center tw:gap-3 tw:border-0 tw:bg-transparent tw:p-0 tw:text-left tw:shadow-none tw:outline-none tw:transition-colors tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-blue-600" aria-label="Open user menu" aria-haspopup="menu" [attr.aria-expanded]="menuOpen" (click)="toggleMenu()">
            <span class="bee-native-avatar tw:flex tw:size-10 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-full tw:text-sm tw:font-semibold" [ngClass]="[avatarConfig.classes, avatarColorClass]">@if (avatarImageUrl) { <img class="bee-native-avatar__image" [src]="avatarImageUrl" [alt]="userName"> } @else { {{ initials }} }</span>
          </button>
        }
        @if (identityAvatarConfig) {
          <button type="button" class="tw:flex tw:items-center tw:gap-3 tw:border-0 tw:bg-transparent tw:p-0 tw:text-left tw:shadow-none tw:outline-none tw:transition-colors tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-blue-600" aria-label="Open user menu" aria-haspopup="menu" [attr.aria-expanded]="menuOpen" (click)="toggleMenu()">
            <span class="bee-native-avatar tw:flex tw:size-10 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-full tw:text-sm tw:font-semibold" [ngClass]="[identityAvatarConfig.classes, avatarColorClass]">@if (avatarImageUrl) { <img class="bee-native-avatar__image" [src]="avatarImageUrl" [alt]="userName"> } @else { {{ initials }} }</span>
            <span class="tw:flex tw:min-w-0 tw:flex-col tw:items-start tw:justify-center tw:gap-0.5">
              <span class="tw:text-[11px] tw:font-medium tw:uppercase tw:tracking-wide tw:text-slate-500 tw:dark:text-slate-400">{{ userRole }}</span>
              <span class="tw:max-w-48 tw:truncate tw:text-sm tw:font-semibold tw:text-slate-800 tw:dark:text-slate-100">{{ userName }}</span>
            </span>
          </button>
        }
        @if (panelDropdownConfig) {
          <nav class="tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-56 tw:overflow-hidden tw:rounded-lg tw:border tw:border-slate-200 tw:bg-white tw:p-1 tw:shadow-lg tw:dark:border-slate-700 tw:dark:bg-slate-900"
            [style.display]="menuOpen ? null : 'none'" [attr.aria-hidden]="!menuOpen" [attr.inert]="menuOpen ? null : ''" aria-label="User menu" role="menu">
            <a href="/dashboard/profile" (click)="navigateTo('/dashboard/profile', $event)" class="tw:flex tw:items-center tw:gap-3 tw:rounded-md tw:px-3 tw:py-2.5 tw:text-sm tw:text-slate-700 tw:no-underline tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800" role="menuitem">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true"><circle cx="12" cy="8" r="3"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>
              <span>Profile</span>
            </a>
            <a href="/dashboard/account-settings" (click)="navigateTo('/dashboard/account-settings', $event)" class="tw:flex tw:items-center tw:gap-3 tw:rounded-md tw:px-3 tw:py-2.5 tw:text-sm tw:text-slate-700 tw:no-underline tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800" role="menuitem">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z"/></svg>
              <span>Account Settings</span>
            </a>
            <a href="/dashboard/activity-log" (click)="navigateTo('/dashboard/activity-log', $event)" class="tw:flex tw:items-center tw:gap-3 tw:rounded-md tw:px-3 tw:py-2.5 tw:text-sm tw:text-slate-700 tw:no-underline tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800" role="menuitem">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>
              <span>Activity Logs</span>
            </a>
            <div class="tw:my-1 tw:border-t tw:border-slate-200 tw:dark:border-slate-700"></div>
            <button type="button" class="tw:flex tw:w-full tw:items-center tw:gap-3 tw:rounded-md tw:px-3 tw:py-2.5 tw:text-left tw:text-sm tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800" role="menuitem" (click)="requestLogout()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></svg>
              <span>Sign Out</span>
            </button>
          </nav>
        }
        @if (!panelDropdownConfig && dropdownConfig) {
          <nav class="bee-native-user-menu tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-48 tw:origin-top-right tw:overflow-hidden tw:rounded-xl tw:border tw:border-slate-200 tw:bg-white tw:p-1 tw:shadow-xl tw:dark:border-slate-700 tw:dark:bg-slate-900"
            [class.bee-native-user-menu--slide]="isSlideDropdown" [class.bee-native-user-menu--slide-open]="isSlideDropdown && menuOpen" [ngClass]="dropdownPanelClasses" [style.display]="!menuOpen && !isSlideDropdown ? 'none' : null" [attr.aria-hidden]="!menuOpen" [attr.inert]="menuOpen ? null : ''" aria-label="User menu" role="menu">
            @if (dropdownConfig.showIdentity) {
              <div class="bee-native-user-menu__identity">
                <span class="bee-native-user-menu__avatar bee-native-avatar" [ngClass]="avatarColorClass">@if (avatarImageUrl) { <img class="bee-native-avatar__image" [src]="avatarImageUrl" [alt]="userName"> } @else { {{ initials }} }</span>
                <span class="bee-native-user-menu__identity-copy"><strong>{{ userName }}</strong><small>{{ userEmail }}</small></span>
              </div>
            }
            @for (item of menuItems; track item.id) {
              <a [href]="item.route" (click)="navigateTo(item.route, $event)" class="bee-native-user-menu__item tw:flex tw:items-center tw:gap-2 tw:rounded-lg tw:px-3 tw:py-2 tw:text-sm tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800 tw:dark:focus-visible:bg-slate-800" role="menuitem">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true">
                  @switch (item.icon) {
                    @case ('circle-user') { <circle cx="12" cy="12" r="10"/><circle cx="12" cy="8" r="3"/><path d="M6.5 19a6 6 0 0 1 11 0"/> }
                    @case ('id-card') { <rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.8-1.5 5.2-1.5 6 0M14 10h4M14 14h4"/> }
                    @case ('settings') { <circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z"/> }
                    @case ('activity') { <path d="M3 12h4l3-8 4 16 3-8h4"/> }
                    @default { <circle cx="12" cy="8" r="3"/><path d="M5 20a7 7 0 0 1 14 0"/> }
                  }
                </svg>
                <span>{{ item.label }}</span>
              </a>
            }
            <div class="bee-native-user-menu__divider"></div>
            <button type="button" class="bee-native-user-menu__item bee-native-user-menu__signout tw:flex tw:w-full tw:items-center tw:gap-2 tw:rounded-lg tw:px-3 tw:py-2 tw:text-sm tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800" role="menuitem" (click)="requestLogout()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true">
                @switch (dropdownConfig.logoutIcon || 'door-open') {
                  @case ('door-open') { <path d="M13 4h7v16h-7"/><path d="M3 12h11m-4-4 4 4-4 4"/><path d="M13 4 7 6v12l6 2"/> }
                  @case ('arrow-right-from-line') { <path d="M3 12h12m-4-4 4 4-4 4M21 5v14"/> }
                  @default { <path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/> }
                }
              </svg>
              <span>Sign Out</span>
            </button>
          </nav>
        }
      </div>
    </header>
  `,
  styles: [`
    .bee-native-user-menu--slide { width: 302px; padding: 8px; border: 1px solid var(--bee-border, #cbd5e1) !important; border-radius: 4px !important; background: var(--bee-surface-raised, #e8edf2) !important; box-shadow: 0 4px 14px rgb(15 23 42 / 7%) !important; transform: translate3d(calc(100% + 160px), 0, 0); visibility: hidden; opacity: 0; pointer-events: none; transition: transform 500ms ease-in-out, opacity 180ms ease-in-out, visibility 0s linear 500ms; will-change: transform; }
    .bee-native-user-menu--slide.bee-native-user-menu--slide-open { transform: translate3d(0, 0, 0); visibility: visible; opacity: 1; pointer-events: auto; transition: transform 500ms ease-in-out, opacity 180ms ease-in-out, visibility 0s; }
    .bee-native-user-menu--slide .bee-native-user-menu__identity { display: flex; align-items: center; gap: 12px; padding: 10px 12px 16px; margin-bottom: 8px; border-bottom: 1px solid var(--bee-border, #cbd5e1); }
    .bee-native-user-menu--slide .bee-native-user-menu__avatar { display: grid; place-items: center; width: 42px; height: 42px; flex: 0 0 42px; border-radius: 50%; background: var(--bee-surface-raised, #e8edf2); color: var(--bee-text, #334155); font-size: 12px; font-weight: 700; }
    .bee-native-user-menu--slide .bee-native-user-menu__identity-copy { display: grid; gap: 4px; min-width: 0; }
    .bee-native-user-menu--slide .bee-native-user-menu__identity-copy strong, .bee-native-user-menu--slide .bee-native-user-menu__identity-copy small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .bee-native-user-menu--slide .bee-native-user-menu__identity-copy strong { color: var(--bee-text, #334155); font-size: 14px; }
    .bee-native-user-menu--slide .bee-native-user-menu__identity-copy small { color: var(--bee-text-muted, #64748b); font-size: 12px; }
    .bee-native-user-menu--slide .bee-native-user-menu__item { min-height: 42px; padding: 9px 10px; border-radius: 4px !important; color: var(--bee-text, #334155); font-size: 14px; font-weight: 600; text-decoration: none; }
    .bee-native-user-menu--slide .bee-native-user-menu__divider { height: 1px; margin: 8px 0; background: var(--bee-border, #cbd5e1); }
    .bee-native-user-menu--slide .bee-native-user-menu__signout { border: 0; background: transparent; cursor: pointer; text-align: left; }
    .bee-native-avatar, .bee-native-user-menu__avatar {
      box-sizing: border-box; overflow: hidden;
      border: 2px solid color-mix(in srgb, #64748b 42%, white);
      border-radius: 9999px; color: #263445; font-weight: 800;
    }
    .bee-native-avatar__image { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
    .bee-avatar-color-1 { background: #dceafe; color: #1e40af; }
    .bee-avatar-color-2 { background: #fce7d6; color: #9a3412; }
    .bee-avatar-color-3 { background: #dcfce7; color: #166534; }
    .bee-avatar-color-4 { background: #f3e8ff; color: #6b21a8; }
    .bee-avatar-color-5 { background: #fce7f3; color: #9d174d; }
    .bee-avatar-color-6 { background: #fef3c7; color: #92400e; }
  `],
})
export class BeeNativeUserHeaderComponent {
  @Input() initials = 'U';
  @Input() userName = 'User';
  @Input() userRole = 'Member';
  @Input() userEmail = '';
  @Input() avatarImageUrl = '';
  @Output() logoutRequested = new EventEmitter<void>();
  @Output() routeRequested = new EventEmitter<string>();
  menuOpen = false;

  constructor(readonly templates: BeeTemplateEngine, private readonly elementRef: ElementRef<HTMLElement>) {}

  @HostListener('document:click', ['$event'])
  closeOnOutsideClick(event: MouseEvent): void {
    if (this.menuOpen && !this.elementRef.nativeElement.contains(event.target as Node)) this.menuOpen = false;
  }

  @HostListener('document:keydown.escape')
  closeOnEscape(): void { this.menuOpen = false; }

  get avatarColorClass(): string {
    const palette = ['bee-avatar-color-1', 'bee-avatar-color-2', 'bee-avatar-color-3', 'bee-avatar-color-4', 'bee-avatar-color-5', 'bee-avatar-color-6'];
    const seed = (this.initials || 'U').toUpperCase();
    const hash = [...seed].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 7);
    return palette[hash % palette.length];
  }

  get fullscreenConfig() { return this.templates.headerElementConfig('header-fullscreen-toggle'); }
  get avatarConfig() { return this.templates.headerElementConfig('user-avatar'); }
  get identityAvatarConfig() { return this.templates.headerElementConfig('user-avatar-identity'); }
  get panelDropdownConfig() { return this.templates.headerElementConfig('user-dropdown-panel'); }
  get slideDropdownConfig() { return this.templates.headerElementConfig('user-dropdown-slide'); }
  get standardDropdownConfig() { return this.templates.headerElementConfig('user-dropdown'); }
  get isSlideDropdown(): boolean { return !!this.slideDropdownConfig; }
  get dropdownConfig() { return this.slideDropdownConfig ?? this.standardDropdownConfig; }
  get menuItems(): BeeTemplateHeaderMenuItem[] { return BASE_USER_MENU_ITEMS; }

  get dropdownPanelClasses(): string {
    const visibility = this.menuOpen ? 'tw:pointer-events-auto' : 'tw:pointer-events-none';
    return [visibility, this.dropdownConfig?.classes ?? ''].filter(Boolean).join(' ');
  }

  toggleMenu(): void { this.menuOpen = !this.menuOpen; }
  navigateTo(route: string, event: MouseEvent): void {
    if (!route || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    this.menuOpen = false;
    this.routeRequested.emit(route);
  }
  requestLogout(): void { this.menuOpen = false; this.logoutRequested.emit(); }
}
