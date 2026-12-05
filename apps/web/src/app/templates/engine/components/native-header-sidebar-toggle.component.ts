import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'bee-native-header-sidebar-toggle',
  standalone: true,
  template: `
    <div class="bee-native-header-sidebar-toggle">
      <button type="button" class="bee-native-header-sidebar-toggle__button"
        aria-label="Toggle sidebar" aria-controls="bee-native-sidebar"
        [attr.aria-expanded]="expanded" (click)="toggleRequested.emit()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16"/>
        </svg>
      </button>
      <ng-content select="bee-native-user-header"></ng-content>
    </div>
  `,
  styles: [`
    :host { display:block; width:100%; min-width:0; }
    .bee-native-header-sidebar-toggle { display:flex; align-items:center; justify-content:space-between; gap:16px; width:100%; min-height:64px; padding:8px 24px; box-sizing:border-box; }
    .bee-native-header-sidebar-toggle__button { display:inline-grid; place-items:center; flex:0 0 40px; width:40px; height:40px; padding:0; color:var(--bee-text,#334155); background:transparent; border:1px solid transparent; border-radius:8px; cursor:pointer; }
    .bee-native-header-sidebar-toggle__button:hover { background:var(--bee-surface-hover,rgb(148 163 184 / 12%)); border-color:var(--bee-border,#e2e8f0); }
    .bee-native-header-sidebar-toggle__button:focus-visible { outline:2px solid var(--bee-accent,#64748b); outline-offset:2px; }
    .bee-native-header-sidebar-toggle__button svg { width:21px; height:21px; }
    :host ::ng-deep bee-native-user-header { display:block; flex:0 1 auto; min-width:0; margin-left:auto; }
    @media (max-width:767px) { .bee-native-header-sidebar-toggle { min-height:60px; padding:8px 12px; gap:8px; } }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BeeNativeHeaderSidebarToggleComponent {
  @Input() expanded = true;
  @Output() toggleRequested = new EventEmitter<void>();
}
