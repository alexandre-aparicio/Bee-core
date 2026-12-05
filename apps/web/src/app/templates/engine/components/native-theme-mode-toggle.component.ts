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
      class="bee-native-theme-mode-toggle tw:inline-flex tw:items-center tw:justify-center"
      [attr.aria-label]="mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
      [attr.title]="mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
      [attr.aria-pressed]="mode === 'dark'"
      (click)="toggleMode()">
      @if (mode === 'dark') {
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="4"></circle>
          <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path>
        </svg>
      } @else {
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.6 8.6 0 1 0 20.2 15.1Z"></path>
        </svg>
      }
    </button>
  `,
  styleUrls: ['./native-theme-mode-toggle.component.css'],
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
