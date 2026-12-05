import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, Input, Output } from '@angular/core';

@Component({
  selector: 'bee-native-user-dropdown-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open) {
      <nav class="tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-56 tw:overflow-hidden tw:rounded-lg tw:border tw:border-slate-200 tw:bg-white tw:p-1 tw:shadow-lg tw:dark:border-slate-700 tw:dark:bg-slate-900"
        aria-label="User menu" role="menu">
        <a href="/dashboard/profile" (click)="navigate('/dashboard/profile',$event)" class="tw:flex tw:items-center tw:gap-3 tw:rounded-md tw:px-3 tw:py-2.5 tw:text-sm tw:text-slate-700 tw:no-underline tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800" role="menuitem">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true"><circle cx="12" cy="8" r="3"/><path d="M5 20a7 7 0 0 1 14 0"/></svg><span>Profile</span>
        </a>
        <a href="/dashboard/account-settings" (click)="navigate('/dashboard/account-settings',$event)" class="tw:flex tw:items-center tw:gap-3 tw:rounded-md tw:px-3 tw:py-2.5 tw:text-sm tw:text-slate-700 tw:no-underline tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800" role="menuitem">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z"/></svg><span>Account Settings</span>
        </a>
        <a href="/dashboard/activity-log" (click)="navigate('/dashboard/activity-log',$event)" class="tw:flex tw:items-center tw:gap-3 tw:rounded-md tw:px-3 tw:py-2.5 tw:text-sm tw:text-slate-700 tw:no-underline tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800" role="menuitem">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg><span>Activity Logs</span>
        </a>
        <div class="tw:my-1 tw:border-t tw:border-slate-200 tw:dark:border-slate-700"></div>
        <button type="button" class="tw:flex tw:w-full tw:items-center tw:gap-3 tw:rounded-md tw:px-3 tw:py-2.5 tw:text-left tw:text-sm tw:text-slate-700 tw:transition-colors tw:hover:bg-slate-100 tw:focus-visible:bg-slate-100 tw:focus-visible:outline-none tw:dark:text-slate-200 tw:dark:hover:bg-slate-800" role="menuitem" (click)="logout.emit()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></svg><span>Sign Out</span>
        </button>
      </nav>
    }
  `,
})
export class BeeNativeUserDropdownPanelComponent {
  @Input() open = false;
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

  navigate(route: string, event: MouseEvent): void {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    this.routeRequested.emit(route);
    this.closed.emit();
  }
}
