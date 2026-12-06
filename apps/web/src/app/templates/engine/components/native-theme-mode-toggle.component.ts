import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BeeTemplateEngine } from '../../template-engine.service';

/**
 * Engine-owned dashboard appearance control.
 * The selected mode and persistence are handled by BeeTemplateEngine.
 * The control owns its neutral light/dark palette and does not depend on
 * package tokens or template-specific styles.
 */
@Component({
  selector: 'bee-native-theme-mode-toggle',
  standalone: true,
  template: `
    <button
      type="button"
      class="tw:inline-flex tw:h-[38px] tw:w-[38px] tw:flex-[0_0_38px] tw:items-center tw:justify-center tw:rounded-[11px] tw:border tw:border-slate-200 tw:bg-white tw:p-0 tw:text-slate-900 tw:transition-[background-color,border-color,color,transform] tw:duration-150 hover:tw:border-slate-300 hover:tw:bg-slate-100 active:tw:scale-[0.96] focus-visible:tw:outline focus-visible:tw:outline-2 focus-visible:tw:outline-slate-500 focus-visible:tw:outline-offset-[3px] motion-reduce:tw:transition-none"
      [class.tw:border-slate-700]="mode === 'dark'"
      [class.tw:bg-slate-800]="mode === 'dark'"
      [class.tw:text-slate-100]="mode === 'dark'"
      [class.hover:tw:border-slate-600]="mode === 'dark'"
      [class.hover:tw:bg-slate-700]="mode === 'dark'"
      [attr.aria-label]="mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
      [attr.title]="mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
      [attr.aria-pressed]="mode === 'dark'"
      (click)="toggleMode()">
      @if (mode === 'dark') {
        <svg class="tw:h-[18px] tw:w-[18px] tw:fill-none tw:stroke-current tw:[stroke-width:1.8] tw:[stroke-linecap:round] tw:[stroke-linejoin:round]" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="4"></circle>
          <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path>
        </svg>
      } @else {
        <svg class="tw:h-[18px] tw:w-[18px] tw:fill-none tw:stroke-current tw:[stroke-width:1.8] tw:[stroke-linecap:round] tw:[stroke-linejoin:round]" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.6 8.6 0 1 0 20.2 15.1Z"></path>
        </svg>
      }
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BeeNativeThemeModeToggleComponent {
  constructor(private readonly templates: BeeTemplateEngine) {}

  get mode(): 'light' | 'dark' {
    return this.templates.getMode('dashboard');
  }

  toggleMode(): void {
    this.templates.toggleMode('dashboard');
  }
}
