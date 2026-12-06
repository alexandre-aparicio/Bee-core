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
      [ngClass]="[classes, open ? openClasses : closedClasses]"
      [attr.aria-hidden]="!open"
      [attr.inert]="open ? null : ''"
      [attr.aria-label]="i18n.t('profile.menu')"
      role="menu"
    >
      @if (showIdentity) {
        <div [ngClass]="identityClasses">
          <span [ngClass]="avatarClasses">{{ initials }}</span>
          <span [ngClass]="identityContentClasses">
            <strong [ngClass]="nameClasses">{{ name }}</strong>
            <small [ngClass]="emailClasses">{{ email }}</small>
          </span>
        </div>
      }

      @for (item of items; track item.id) {
        @if (item.action === 'logout') {
          <button
            type="button"
            [ngClass]="itemClasses"
            role="menuitem"
            (click)="requestLogout()"
          >
            <bee-icon [name]="item.icon" [size]="iconSize" />
            <span>{{ item.label }}</span>
          </button>
        } @else if (item.route) {
          <a
            [href]="item.route"
            (click)="navigate(item.route, $event)"
            [ngClass]="itemClasses"
            role="menuitem"
          >
            <bee-icon [name]="item.icon" [size]="iconSize" />
            <span>{{ item.label }}</span>
          </a>
        }
      }
    </nav>
  `,
})
export class BeeNativeUserDropdownSlideComponent {
  @Input() open = false;
  @Input() classes = '';
  @Input() openClasses = '';
  @Input() closedClasses = '';
  @Input() identityClasses = '';
  @Input() avatarClasses = '';
  @Input() identityContentClasses = '';
  @Input() nameClasses = '';
  @Input() emailClasses = '';
  @Input() itemClasses = '';
  @Input() iconSize = '16px';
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
