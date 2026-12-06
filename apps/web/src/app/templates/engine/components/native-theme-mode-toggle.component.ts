import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BeeTemplateEngine } from '../../template-engine.service';

/**
 * Engine-owned dashboard appearance control.
 * The selected mode and persistence are handled by BeeTemplateEngine;
 * this component only exposes the native interaction.
 */
@Component({
  selector: 'bee-native-theme-mode-toggle',
  standalone: true,
  template: `
    <button
      type="button"
      [class]="'tw:inline-flex tw:h-[38px] tw:w-[38px] tw:flex-[0_0_38px] tw:items-center tw:justify-center tw:rounded-[11px] tw:border tw:p-0 tw:transition-[background-color,border-color,color,transform] tw:duration-150 hover:tw:border-[var(--bee-accent,_currentColor)] active:tw:scale-[0.96] focus-visible:tw:outline focus-visible:tw:outline-2 focus-visible:tw:outline-[var(--bee-accent,_currentColor)] focus-visible:tw:outline-offset-[3px] motion-reduce:tw:transition-none ' + (mode === 'dark' ? 'tw:border-[var(--bee-border,_#334155)] tw:bg-[var(--bee-surface,_#1e293b)] tw:text-[var(--bee-text,_#f1f5f9)] hover:tw:bg-[color-mix(in_srgb,var(--bee-accent,_currentColor)_12%,var(--bee-surface,_#1e293b))]' : 'tw:border-[var(--bee-border,_#dbe2ea)] tw:bg-[var(--bee-surface,_#ffffff)] tw:text-[var(--bee-text,_#172033)] hover:tw:bg-[color-mix(in_srgb,var(--bee-accent,_currentColor)_8%,var(--bee-surface,_#ffffff))]') "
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
