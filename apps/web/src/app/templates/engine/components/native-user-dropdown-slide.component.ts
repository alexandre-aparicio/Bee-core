import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BeeIconComponent } from '../../../core/icons/bee-icon.component';
import type { BeeTemplateHeaderMenuItem } from '../header-config.types';
import { BeeI18nService } from '../../../i18n/bee-i18n.service';

@Component({
  selector: 'bee-native-user-dropdown-slide',
  standalone: true,
  imports: [CommonModule, BeeIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav
      class="tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-72 sm:tw:w-80 tw:overflow-hidden tw:rounded-lg tw:border tw:border-slate-200 tw:bg-white tw:p-2 tw:text-slate-900 tw:shadow-sm tw:transition-all tw:duration-150 tw:ease-in-out tw:motion-reduce:duration-0 tw:dark:border-slate-700 tw:dark:bg-slate-900 tw:dark:text-slate-100"
      [class.tw:translate-x-full]="!open"
      [class.tw:translate-x-0]="open"
      [class.tw:invisible]="!open"
      [class.tw:visible]="open"
      [class.tw:opacity-0]="!open"
      [class.tw:opacity-100]="open"
      [class.tw:pointer-events-none]="!open"
      [class.tw:pointer-events-auto]="open"
      [attr.aria-hidden]="!open"
      [attr.inert]="open ? null : ''"
      [attr.aria-label]="i18n.t('profile.menu')"
      role="menu"
    >
      @if (showIdentity) {
        <div class="tw:mb-2 tw:flex tw:items-center tw:gap-3 tw:border-b tw:border-slate-200 tw:dark:border-slate-700 tw:px-3 tw:pb-4 tw:pt-2">
          <span class="tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-full tw:bg-slate-100 tw:text-slate-700 tw:dark:bg-slate-800 tw:dark:text-slate-200 tw:text-xs tw:font-bold">
            {{ initials }}
          </span>
          <span class="tw:grid tw:min-w-0 tw:gap-1">
            <strong class="tw:truncate tw:text-sm tw:font-semibold">{{ name }}</strong>
            <small class="tw:truncate tw:text-xs tw:text-slate-500 tw:dark:text-slate-400">{{ email }}</small>
          </span>
        </div>
      }

      @for (item of items; track item.id) {
        @if (item.action === 'logout') {
          <button
            type="button"
            class="tw:flex tw:min-h-10 tw:w-full tw:items-center tw:gap-3 tw:rounded-lg tw:border-0 tw:bg-transparent tw:px-3 tw:py-2 tw:text-left tw:text-sm tw:font-semibold tw:text-slate-700 tw:transition-colors tw:duration-150 tw:dark:text-slate-200 tw:hover:bg-slate-50 tw:dark:hover:bg-slate-800 tw:focus-visible:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-blue-600 tw:active:bg-slate-100 tw:dark:active:bg-slate-700"
            role="menuitem"
            (click)="requestLogout()"
          >
            <bee-icon [name]="item.icon" size="16px" />
            <span>{{ item.label }}</span>
          </button>
        } @else if (item.route) {
          <a
            [href]="item.route"
            (click)="navigate(item.route, $event)"
            class="tw:flex tw:min-h-10 tw:items-center tw:gap-3 tw:rounded-lg tw:px-3 tw:py-2 tw:text-sm tw:font-semibold tw:text-slate-700 tw:dark:text-slate-200 tw:no-underline tw:transition-colors tw:duration-150 tw:hover:bg-slate-50 tw:dark:hover:bg-slate-800 tw:focus-visible:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-blue-600 tw:active:bg-slate-100 tw:dark:active:bg-slate-700"
            role="menuitem"
          >
            <bee-icon [name]="item.icon" size="16px" />
            <span>{{ item.label }}</span>
          </a>
        }
      }
    </nav>
  `,
})
export class BeeNativeUserDropdownSlideComponent {
  @Input() open = false;
  @Input() showIdentity = false;
  @Input() initials = '';
  @Input() name = '';
  @Input() email = '';
  @Input() items: ReadonlyArray<BeeTemplateHeaderMenuItem> = [];

  @Output() closed = new EventEmitter<void>();
  @Output() routeRequested = new EventEmitter<string>();
  @Output() logout = new EventEmitter<void>();

  constructor(private readonly elementRef: ElementRef<HTMLElement>, public readonly i18n: BeeI18nService) {}

  @HostListener('document:click', ['$event'])
  closeOutside(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (this.open && !this.elementRef.nativeElement.contains(target) && !target.closest('[data-user-menu-trigger]')) {
      this.closed.emit();
    }
  }

  @HostListener('document:keydown.escape')
  closeEscape(): void {
    if (this.open) {
      this.closed.emit();
      this.focusTrigger();
    }
  }

  @HostListener('keydown', ['$event'])
  onMenuKeydown(event: KeyboardEvent): void {
    const menuItems = Array.from(this.elementRef.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    if (!menuItems.length) return;
    const current = menuItems.indexOf(this.elementRef.nativeElement.ownerDocument.activeElement as HTMLElement);
    let next: number | undefined;
    if (event.key === 'ArrowDown') next = (current + 1 + menuItems.length) % menuItems.length;
    else if (event.key === 'ArrowUp') next = (current - 1 + menuItems.length) % menuItems.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = menuItems.length - 1;
    if (next !== undefined) {
      event.preventDefault();
      menuItems[next].focus();
    }
  }

  private focusTrigger(): void {
    this.elementRef.nativeElement.ownerDocument.querySelector<HTMLElement>('[data-user-menu-trigger]')?.focus();
  }

  requestLogout(): void {
    this.logout.emit();
    this.closed.emit();
    this.focusTrigger();
  }

  navigate(route: string, event: MouseEvent): void {
    if (!route || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    this.routeRequested.emit(route);
    this.closed.emit();
  }
}
