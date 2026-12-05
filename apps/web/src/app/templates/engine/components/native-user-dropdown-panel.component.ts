import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, Input, Output } from '@angular/core';

@Component({
  selector: 'bee-native-user-dropdown-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open) {
      <nav class="tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-56 tw:overflow-hidden tw:rounded-lg tw:border tw:border-slate-200 tw:bg-white tw:p-1 tw:shadow-lg tw:dark:border-slate-700 tw:dark:bg-slate-900"
        aria-label="User menu" role="menu">
        <a href="/dashboard/profile" (click)="navigate('/dashboard/profile',$event)" class="item" role="menuitem">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true"><circle cx="12" cy="8" r="3"/><path d="M5 20a7 7 0 0 1 14 0"/></svg><span>Profile</span>
        </a>
        <a href="/dashboard/account-settings" (click)="navigate('/dashboard/account-settings',$event)" class="item" role="menuitem">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z"/></svg><span>Account Settings</span>
        </a>
        <a href="/dashboard/activity-log" (click)="navigate('/dashboard/activity-log',$event)" class="item" role="menuitem">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg><span>Activity Logs</span>
        </a>
        <div class="tw:my-1 tw:border-t tw:border-slate-200 tw:dark:border-slate-700"></div>
        <button type="button" class="item tw:w-full tw:text-left" role="menuitem" (click)="logout.emit()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-4 tw:shrink-0" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></svg><span>Sign Out</span>
        </button>
      </nav>
    }
  `,
  styles: [`
    .item { display:flex; align-items:center; gap:12px; border:0; border-radius:6px; padding:10px 12px; color:#334155; font-size:14px; text-decoration:none; transition:background-color .15s; }
    .item:hover,.item:focus-visible { background:#f1f5f9; outline:none; }
    :host-context(.dark) .item { color:#e2e8f0; }
    :host-context(.dark) .item:hover,:host-context(.dark) .item:focus-visible { background:#1e293b; }
  `],
})
export class BeeNativeUserDropdownPanelComponent {
  @Input() open = false;
  @Output() closed = new EventEmitter<void>();
  @Output() routeRequested = new EventEmitter<string>();
  @Output() logout = new EventEmitter<void>();

  constructor(private readonly elementRef: ElementRef<HTMLElement>) {}

  @HostListener('document:click', ['$event'])
  closeOutside(event: MouseEvent): void {
    if (this.open && !this.elementRef.nativeElement.contains(event.target as Node)) this.closed.emit();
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
