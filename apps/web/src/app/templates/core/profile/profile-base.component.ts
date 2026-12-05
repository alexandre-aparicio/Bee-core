import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Template-neutral Profile page frame.
 *
 * It owns only the page composition contract (heading + body). Profile data,
 * permissions, validation and persistence stay with the feature that owns them.
 * Each template can project its own heading and body markup into this frame.
 */
@Component({
  selector: 'bee-profile-base',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <main class="tw:mx-auto tw:w-full tw:max-w-[1180px] tw:px-4 tw:pb-9 tw:pt-1 sm:tw:px-6">
      <ng-content select="[profile-heading]"></ng-content>
      <section class="tw:min-w-0">
        <ng-content select="[profile-content]"></ng-content>
      </section>
    </main>
  `
})
export class BeeProfileBaseComponent {}
