import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { BeeIconComponent } from '../../../core/icons/bee-icon.component';
import type { BeeTemplateHeaderMenuItem } from '../header-config.types';

@Component({
  selector: 'bee-native-user-dropdown-panel',
  standalone: true,
  imports: [BeeIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open) {
      <nav class="tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-56 tw:overflow-hidden tw:rounded-lg tw:border tw:border-slate-200 tw:bg-white tw:p-1 tw:shadow-lg tw:dark:border-slate-700 tw:dark:bg-slate-900"
        aria-label="User menu" role="menu">
        @for (item of items; track item.id) {
          @if (item.action === 'logout') {
            <button type="button" class="tw:flex tw:w-full tw:items-center tw:gap-3 tw:rounded-md tw:border-0 tw:bg-transparent tw:px-3 tw:py-2.5 tw:text-left tw:text-sm tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:outline-none tw:focus-visible:ring-2 tw:dark:text-slate-200 tw:dark:hover:bg-slate-800" role="menuitem" (click)="requestLogout()">
              <bee-icon [name]="item.icon" size="16px"></bee-icon><span>{{ item.label }}</span>
            </button>
          } @else if (item.route) {
            <a [href]="item.route" (click)="navigate(item.route, $event)" class="tw:flex tw:items-center tw:gap-3 tw:rounded-md tw:px-3 tw:py-2.5 tw:text-sm tw:text-slate-700 tw:no-underline tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800" role="menuitem">
              <bee-icon [name]="item.icon" size="16px"></bee-icon><span>{{ item.label }}</span>
            </a>
          }
        }
      </nav>
    }
  `,
})
export class BeeNativeUserDropdownPanelComponent {
  @Input() open = false;
  @Input() items: ReadonlyArray<BeeTemplateHeaderMenuItem> = [];
  @Output() closed = new EventEmitter<void>();
  @Output() routeRequested = new EventEmitter<string>();
  @Output() logout = new EventEmitter<void>();

  constructor(private readonly elementRef: ElementRef<HTMLElement>) {}

  @HostListener('document:click', ['$event'])
  closeOutside(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest('[data-user-menu-trigger]')) return;
    if (this.open && !this.elementRef.nativeElement.contains(target)) this.closed.emit();
  }

  @HostListener('document:keydown.escape')
  closeEscape(): void { if (this.open) this.closed.emit(); }

  requestLogout(): void { this.logout.emit(); this.closed.emit(); }

  navigate(route: string, event: MouseEvent): void {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    this.routeRequested.emit(route);
    this.closed.emit();
  }
}
