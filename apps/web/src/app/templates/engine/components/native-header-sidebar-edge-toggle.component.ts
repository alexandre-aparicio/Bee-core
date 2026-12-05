import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'bee-native-header-sidebar-edge-toggle',
  standalone: true,
  template: `
    <div class="bee-native-header-sidebar-edge-toggle">
      <div class="bee-native-header-sidebar-edge-toggle__brand-zone">
        <span class="bee-native-header-sidebar-edge-toggle__brand-mark" role="img" aria-label="Bee Core">
          <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
            <path d="M20 3.5 31.7 10.25v13.5L20 30.5 8.3 23.75v-13.5L20 3.5Z" fill="currentColor" opacity=".12"/>
            <path d="M20 7.5 28.2 12.25v9.5L20 26.5l-8.2-4.75v-9.5L20 7.5Z" stroke="currentColor" stroke-width="2"/>
            <path d="m15.5 17 3 3 6-7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>
        <button type="button" class="bee-native-header-sidebar-edge-toggle__button"
          aria-label="Toggle sidebar" aria-controls="bee-native-sidebar"
          [attr.aria-expanded]="expanded" (click)="toggleRequested.emit()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m14.5 5-7 7 7 7"/>
          </svg>
        </button>
      </div>
      <ng-content select="bee-native-user-header"></ng-content>
    </div>
  `,
  styles: [`
    :host { display:block; width:100%; min-width:0; }
    .bee-native-header-sidebar-edge-toggle { display:flex; align-items:center; justify-content:space-between; gap:16px; width:100%; min-height:64px; padding:8px 24px; box-sizing:border-box; }
    .bee-native-header-sidebar-edge-toggle__brand-zone { display:flex; align-items:center; justify-content:space-between; flex:0 0 248px; width:248px; min-width:0; align-self:stretch; margin:-8px 0 -8px -24px; padding:0 8px 0 22px; box-sizing:border-box; border-right:1px solid var(--bee-border,#e2e8f0); transition:width 220ms ease,flex-basis 220ms ease; }
    .bee-native-header-sidebar-edge-toggle__brand-mark { display:grid; place-items:center; width:40px; height:40px; flex:0 0 40px; color:var(--bee-accent,#475569); }
    .bee-native-header-sidebar-edge-toggle__brand-mark svg { display:block; width:36px; height:36px; }
    .bee-native-header-sidebar-edge-toggle__button { display:inline-grid; place-items:center; flex:0 0 40px; width:40px; height:40px; padding:0; color:var(--bee-text,#334155); background:var(--bee-surface-raised,#fff); border:1px solid var(--bee-border,#e2e8f0); border-radius:8px; cursor:pointer; transition:transform 220ms ease,background-color 160ms ease; }
    .bee-native-header-sidebar-edge-toggle__button:hover { background:var(--bee-surface-hover,rgb(148 163 184 / 12%)); }
    .bee-native-header-sidebar-edge-toggle__button:focus-visible { outline:2px solid var(--bee-accent,#64748b); outline-offset:2px; }
    .bee-native-header-sidebar-edge-toggle__button svg { width:21px; height:21px; }
    :host-context(.bee-native-layout--sidebar-collapsed) .bee-native-header-sidebar-edge-toggle__brand-zone { flex-basis:68px; width:68px; padding:0 4px; }
    :host-context(.bee-native-layout--sidebar-collapsed) .bee-native-header-sidebar-edge-toggle__brand-mark { display:none; }
    :host-context(.bee-native-layout--sidebar-collapsed) .bee-native-header-sidebar-edge-toggle__button svg { transform:rotate(180deg); }
    :host ::ng-deep bee-native-user-header { display:block; flex:1 1 auto; min-width:0; margin-left:auto; }
    @media (max-width:767px) {
      .bee-native-header-sidebar-edge-toggle { min-height:60px; padding:8px 12px; gap:8px; }
      .bee-native-header-sidebar-edge-toggle__brand-zone { flex:0 0 auto; width:auto; margin:-8px 0 -8px -12px; padding:0 8px 0 12px; border-right:0; }
      .bee-native-header-sidebar-edge-toggle__brand-mark { display:none; }
      :host-context(.bee-native-layout--sidebar-collapsed) .bee-native-header-sidebar-edge-toggle__brand-zone { flex-basis:auto; width:auto; }
    }
    @media (prefers-reduced-motion:reduce) { .bee-native-header-sidebar-edge-toggle__brand-zone,.bee-native-header-sidebar-edge-toggle__button { transition:none; } }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BeeNativeHeaderSidebarEdgeToggleComponent {
  @Input() expanded = true;
  @Output() toggleRequested = new EventEmitter<void>();
}
