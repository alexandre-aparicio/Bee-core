import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import type { BeeTemplateHeaderMenuItem, BeeTemplateMenuIcon } from '../header-config.types';

@Component({
  selector: 'bee-native-user-dropdown-slide',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav
      class="bee-native-user-menu bee-native-user-menu--slide tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-[302px] tw:overflow-hidden tw:rounded-md tw:border tw:border-slate-300 tw:bg-slate-100 tw:p-2 tw:text-slate-700 tw:shadow-md"
      [class.bee-native-user-menu--slide-open]="open"
      [ngClass]="classes"
      [attr.aria-hidden]="!open"
      [attr.inert]="open ? null : ''"
      aria-label="User menu"
      role="menu"
    >
      @if (showIdentity) {
        <div class="bee-native-user-menu__identity tw:mb-2 tw:flex tw:items-center tw:gap-3 tw:border-b tw:border-slate-300 tw:px-3 tw:pb-4 tw:pt-2">
          <span class="bee-native-user-menu__avatar tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-full tw:bg-slate-200 tw:text-xs tw:font-bold">
            {{ initials }}
          </span>
          <span class="bee-native-user-menu__identity-copy tw:grid tw:min-w-0 tw:gap-1">
            <strong class="tw:truncate tw:text-sm tw:font-semibold">{{ name }}</strong>
            <small class="tw:truncate tw:text-xs tw:text-slate-500">{{ email }}</small>
          </span>
        </div>
      }

      @for (item of items; track item.id) {
        <a
          [href]="item.route"
          (click)="navigate(item.route, $event)"
          class="bee-native-user-menu__item tw:flex tw:min-h-10 tw:items-center tw:gap-3 tw:rounded-md tw:px-3 tw:py-2 tw:text-sm tw:font-semibold tw:text-slate-700 tw:no-underline tw:transition-colors hover:tw:bg-slate-200 focus-visible:tw:outline-none focus-visible:tw:ring-2 focus-visible:tw:ring-slate-400"
          role="menuitem"
        >
          <svg class="tw:size-4 tw:shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path [attr.d]="iconPath(menuIcons[item.id] ?? (item.id === 'profile' && profileIcon ? profileIcon : item.icon))" />
          </svg>
          <span>{{ item.label }}</span>
        </a>
      }

      <div class="bee-native-user-menu__divider tw:my-2 tw:h-px tw:bg-slate-300"></div>

      <button
        type="button"
        class="bee-native-user-menu__signout tw:flex tw:min-h-10 tw:w-full tw:items-center tw:gap-3 tw:rounded-md tw:px-3 tw:py-2 tw:text-left tw:text-sm tw:font-semibold tw:text-slate-700 hover:tw:bg-slate-200 focus-visible:tw:outline-none focus-visible:tw:ring-2 focus-visible:tw:ring-slate-400"
        role="menuitem"
        (click)="logout.emit()"
      >
        <svg class="tw:size-4 tw:shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path [attr.d]="iconPath(logoutIcon)" />
        </svg>
        <span>Sign Out</span>
      </button>
    </nav>
  `,
  // Only the slide/visibility transition belongs in component CSS.
  // Shape, spacing, borders, colors, typography and icons are Tailwind/native-template concerns.
  styles: [`
    .bee-native-user-menu--slide {
      transform: translate3d(calc(100% + 160px), 0, 0);
      visibility: hidden;
      opacity: 0;
      pointer-events: none;
      transition: transform 500ms ease-in-out, opacity 180ms ease-in-out, visibility 0s linear 500ms;
      will-change: transform;
    }
    .bee-native-user-menu--slide-open {
      transform: translate3d(0, 0, 0);
      visibility: visible;
      opacity: 1;
      pointer-events: auto;
      transition: transform 500ms ease-in-out, opacity 180ms ease-in-out, visibility 0s;
    }
    @media (prefers-reduced-motion: reduce) {
      .bee-native-user-menu--slide,
      .bee-native-user-menu--slide-open {
        transition-duration: 1ms;
      }
    }
  `]
})
export class BeeNativeUserDropdownSlideComponent {
  @Input() open = false;
  @Input() classes = '';
  @Input() showIdentity = false;
  @Input() initials = 'U';
  @Input() name = 'User';
  @Input() email = '';
  @Input() items: ReadonlyArray<BeeTemplateHeaderMenuItem> = [];
  @Input() profileIcon?: BeeTemplateMenuIcon;
  @Input() menuIcons: Partial<Record<string, BeeTemplateMenuIcon>> = {};
  @Input() logoutIcon: BeeTemplateMenuIcon = 'log-out';

  @Output() closed = new EventEmitter<void>();
  @Output() routeRequested = new EventEmitter<string>();
  @Output() logout = new EventEmitter<void>();

  constructor(private readonly elementRef: ElementRef<HTMLElement>) {}

  @HostListener('document:click', ['$event'])
  closeOutside(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (this.open && !this.elementRef.nativeElement.contains(target) && !target.closest('[data-user-menu-trigger]')) {
      this.closed.emit();
    }
  }

  @HostListener('document:keydown.escape')
  closeEscape(): void {
    if (this.open) this.closed.emit();
  }

  iconPath(icon: BeeTemplateMenuIcon): string {
    const paths: Record<BeeTemplateMenuIcon, string> = {
      user: 'M20 21a8 8 0 0 0-16 0',
      'circle-user': 'M18 20a6 6 0 0 0-12 0 M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
      'id-card': 'M16 10h2 M16 14h2 M6 18h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2 M9 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M7 14a3 3 0 0 1 4 0',
      'sliders-horizontal': 'M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M2 14h4 M10 8h4 M18 16h4',
      'chart-no-axes-combined': 'M3 3v18h18 M18 17V9 M13 17V5 M8 17v-3',
      settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 1.7-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5v.2h-2.4v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1L8 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H6.7v-2.4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L8 8.6l1.7-1.7.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5v-.2h2.4v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.7 1.7-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.2V14h-.2a1.7 1.7 0 0 0-1.5 1z',
      activity: 'M22 12h-4l-3 9L9 3l-3 9H2',
      'log-out': 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9',
      'door-open': 'M13 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7 M13 4l7 2v12l-7 2z M16 12h.01',
      'arrow-right-from-line': 'M3 12h12 M11 8l4 4-4 4 M21 3v18'
    };
    return paths[icon] ?? paths.user;
  }

  navigate(route: string, event: MouseEvent): void {
    if (!route || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    this.routeRequested.emit(route);
    this.closed.emit();
  }
}
