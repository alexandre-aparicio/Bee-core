import { ChangeDetectionStrategy, Component, HostListener, Input } from '@angular/core';

@Component({
  selector: 'bee-native-header-fullscreen-toggle',
  standalone: true,
  template: `
    <button type="button"
      class="tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-lg tw:border-0 tw:bg-transparent tw:p-0 tw:text-slate-500 tw:transition-colors hover:tw:bg-slate-100 hover:tw:text-slate-900 focus-visible:tw:outline-2 focus-visible:tw:outline-offset-2 focus-visible:tw:outline-blue-600 tw:dark:text-slate-300 tw:dark:hover:bg-slate-800 tw:dark:hover:text-white"
      [class]="classes"
      [attr.aria-label]="isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'"
      [attr.title]="isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'"
      [attr.aria-pressed]="isFullscreen"
      (click)="toggleFullscreen()">
      @if (isFullscreen) {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-5" aria-hidden="true">
          <path d="M8 3v5H3M16 3v5h5M8 21v-5H3M16 21v-5h5"/>
        </svg>
      } @else {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="tw:size-5" aria-hidden="true">
          <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>
        </svg>
      }
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BeeNativeHeaderFullscreenToggleComponent {
  @Input() classes = '';
  isFullscreen = typeof document !== 'undefined' && document.fullscreenElement !== null;

  @HostListener('document:fullscreenchange')
  onFullscreenChange(): void {
    this.isFullscreen = typeof document !== 'undefined' && document.fullscreenElement !== null;
  }

  async toggleFullscreen(): Promise<void> {
    if (typeof document === 'undefined') return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // The browser may reject fullscreen when the current context does not allow it.
    }
  }
}
