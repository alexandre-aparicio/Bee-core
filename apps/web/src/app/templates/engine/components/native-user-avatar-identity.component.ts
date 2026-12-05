import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'bee-native-user-avatar-identity',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="tw:flex tw:items-center tw:gap-3 tw:border-0 tw:bg-transparent tw:p-0 tw:text-left tw:outline-none tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-blue-600"
      data-user-menu-trigger aria-label="Open user menu" aria-haspopup="menu" [attr.aria-expanded]="expanded" (click)="activate.emit()">
      <span class="bee-native-avatar tw:flex tw:size-10 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-full tw:text-sm tw:font-semibold"
        [ngClass]="[classes, colorClass]">
        @if (imageUrl) { <img class="bee-native-avatar__image" [src]="imageUrl" [alt]="name"> } @else { {{ initials }} }
      </span>
      <span class="tw:flex tw:min-w-0 tw:flex-col tw:items-start tw:justify-center tw:gap-0.5">
        <span class="tw:text-[11px] tw:font-medium tw:uppercase tw:tracking-wide tw:text-slate-500 tw:dark:text-slate-400">{{ role }}</span>
        <span class="tw:max-w-48 tw:truncate tw:text-sm tw:font-semibold tw:text-slate-800 tw:dark:text-slate-100">{{ name }}</span>
      </span>
    </button>
  `,
  styles: [`
    .bee-native-avatar { box-sizing:border-box; overflow:hidden; border:2px solid color-mix(in srgb,#64748b 42%,white); border-radius:9999px; color:#263445; font-weight:800; }
    .bee-native-avatar__image { display:block; width:100%; height:100%; object-fit:cover; border-radius:inherit; }
    .bee-avatar-color-1 { background:#dceafe; color:#1e40af; }
    .bee-avatar-color-2 { background:#fce7d6; color:#9a3412; }
    .bee-avatar-color-3 { background:#dcfce7; color:#166534; }
    .bee-avatar-color-4 { background:#f3e8ff; color:#6b21a8; }
    .bee-avatar-color-5 { background:#fce7f3; color:#9d174d; }
    .bee-avatar-color-6 { background:#fef3c7; color:#92400e; }
  `],
})
export class BeeNativeUserAvatarIdentityComponent {
  @Input() initials = 'U';
  @Input() name = 'User';
  @Input() role = 'Member';
  @Input() imageUrl = '';
  @Input() classes = '';
  @Input() colorClass = '';
  @Input() expanded = false;
  @Output() activate = new EventEmitter<void>();
}
