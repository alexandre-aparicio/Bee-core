# Paper template clean rebuild

**Status:** Phase 0 — baseline and implementation contract  
**Working branch:** `feat/paper-template-clean-rebuild`  
**Base:** `main`  
**Abandoned work:** PR #290 (`feat/paper-uno-header-sidebar`) is closed and is not an implementation source.

## Objective

Rebuild Paper as an independently implemented Angular presentation package. Paper must reproduce the visual system in `docs/uno.html` and `docs/uno.css`, rather than restyling the existing shared dashboard shell.

This is an architectural rebuild, not a CSS patch, theme toggle, or recoloring exercise.

## Non-negotiable ownership model

| Layer | Owns | Must not own |
|---|---|---|
| Core application / dashboard facade | Authentication, authorization, navigation state, route transitions, tenant/workspace state, feature data, API calls, feature actions, plugin lifecycle, translations and permission decisions | Template-specific DOM structure, layout, typography, spacing, colors, borders, shadows or icon presentation |
| Shared headless contracts and feature adapters | Typed inputs/outputs, state selectors, commands, accessibility and behavior contracts consumed by templates | Visual markup, template CSS or assumptions about a particular template |
| Base template contract | Minimal lifecycle and integration contract required to mount a template; neutral reset only where technically unavoidable | A prebuilt dashboard shell, shared header/sidebar markup or visual component library |
| Paper package | Its complete dashboard composition: shell, header, sidebar, navigation rendering, workspace, responsive behavior, component markup, icon choices, typography, spacing and all visual styles | Business rules, authorization decisions, API access, duplicate feature state or alternate implementations of Core services |
| Midnight package | Its own complete dashboard composition and visual system | Paper presentation or Paper CSS |
| Future packages | Their own complete composition and visual system, using the same headless Core contracts | Inheritance from Paper/Midnight presentation |

The only permitted inheritance is from minimal, presentation-neutral base contracts. Paper and Midnight must not inherit from one another or from a shared visual dashboard component.

## Reference fidelity

- Treat `docs/uno.html` and the complete `docs/uno.css` as the source of truth for Paper's visual design.
- Port the reference's actual composition and visual rules into Paper's own package. Do not approximate it by applying a few overrides to existing Bee dashboard classes.
- Preserve the full reference stylesheet functionality that is relevant to the dashboard. If adaptation is required for Angular, document each adaptation and keep it inside Paper.
- Paper's stylesheet must be scoped to the Paper host so it cannot change Midnight, public templates, Core feature components outside Paper, or remote plugin surfaces.
- Do not use shared `bee-dash-*`, `dash-nav`, `settings-nav` or other legacy dashboard-shell selectors as Paper's structural contract.
- Use Paper-owned semantic classes and Uno utilities in Paper markup. Do not create a second palette by mixing unrelated Bee theme tokens with the Uno reference.

## Functional preservation

The rebuild must preserve all existing Core behavior and feature capabilities, including:

- Authentication and logout.
- Tenant/workspace selection and switching.
- Permission-filtered navigation and nested navigation.
- Dashboard content and widgets.
- Marketplace and plugin outlets.
- Organization, company, users, teams and roles.
- Settings and platform administration.
- Notifications, messages and mail.
- Profile and account menus.
- Template selection and appearance mode controls.
- Template slots and plugin extension points.
- Mobile navigation, keyboard navigation, focus handling and accessibility.
- Existing routes, API contracts, translation keys, permissions and stable IDs.

A template may choose how and where to render a capability, but it must not decide whether the user is authorized to use it. Core remains authoritative.

## Required phase gates

### Phase 0 — clean baseline and contract
- Start from `main` on `feat/paper-template-clean-rebuild`.
- Record the abandoned PR and explicitly exclude its implementation from reuse.
- Inventory the current template runtime, Core state/commands, feature components, slots, tests and Uno reference.
- Agree the ownership boundaries and regression matrix in this document.
- **Gate:** no implementation changes until the inventory identifies every Core behavior that the templates must render.

### Phase 1 — extract presentation-neutral Core contracts
- Separate dashboard state, navigation descriptors, permission-filtered capabilities and user actions from the existing dashboard DOM.
- Define typed headless contracts/adapters that expose state and commands without rendering a shell.
- Keep API calls, authorization and business behavior in Core.
- Add contract/unit tests for state and actions.
- **Gate:** existing dashboard behavior remains testable without relying on Paper or Midnight markup.

### Phase 2 — establish the minimal template mounting contract
- Reduce the base layer to the minimum neutral contract required to mount a selected template and pass Core adapters.
- Remove shared dashboard header/sidebar/content presentation from the base ownership boundary.
- Keep template registry, selection, lifecycle, mode persistence and slots working.
- **Gate:** both templates can be mounted independently without a shared dashboard visual component.

### Phase 3 — implement Paper from the Uno reference
- Build Paper's own Angular shell, header, sidebar, navigation, workspace and responsive layout.
- Port the complete relevant Uno stylesheet into Paper's own scoped styling pipeline.
- Use Paper-owned markup and classes; do not wrap or restyle the old shared dashboard component.
- Connect Paper components to the headless Core contracts.
- **Gate:** Paper Light and Dark match the intended reference and all Core capabilities are reachable through Paper.

### Phase 4 — keep Midnight independent and regression-safe
- Keep Midnight's own layout and styles.
- Connect Midnight to the same headless Core contracts without importing Paper components, classes or CSS.
- Remove any accidental presentation inheritance between the packages.
- **Gate:** Midnight Light and Dark remain visually and functionally unchanged.

### Phase 5 — isolate styles and validate package boundaries
- Verify CSS scoping, utility generation, cascade order, fonts, resets, responsive variants and dark-mode behavior.
- Prove Paper CSS does not affect Midnight, public templates, shared Core components outside the active host or remote plugins.
- Add automated checks for forbidden legacy shell selectors and cross-template leakage.
- **Gate:** style isolation checks pass; no global Uno reset or utility leakage.

### Phase 6 — functional and visual regression
- Test every capability listed under Functional preservation.
- Test Paper and Midnight in Light/Dark at desktop, tablet and mobile breakpoints.
- Verify navigation, keyboard/focus behavior, menus, forms, tables, dialogs, notifications, plugins and slots.
- Compare screenshots against the Uno reference and approved Midnight baselines.
- **Gate:** no known functional regression and visual tests pass.

### Phase 7 — CI, review and delivery
- Run formatting, lint, type-check, unit tests, production build, template/style audits and Playwright E2E/screenshot tests.
- Publish screenshots and test evidence in the pull request.
- Open a new PR from this clean branch only after all blocking checks pass.
- Do not merge or deploy without explicit authorization.

## Explicitly rejected approaches

- Reusing PR #290's Paper dashboard component or its CSS patches as the starting point.
- Treating Paper as a color/token variant of Midnight.
- Keeping a shared visual dashboard shell and adding template-specific overrides.
- Copying legacy dashboard classes into Paper and changing their declarations.
- Duplicating business logic, API calls, permission checks or navigation state inside a template.
- Claiming a phase is complete because code compiles while visual or behavioral tests fail.
- Declaring CI green without a successful run on the exact commit being reported.

## Completion definition

The rebuild is complete only when Paper and Midnight own independent presentation implementations, both consume the same presentation-neutral Core contracts, all existing Core behavior is preserved, the Uno reference is faithfully implemented in Paper, style isolation is proven, and all required CI checks pass on the final PR commit.


## Phase 0 inventory — verified against clean `main`

The following is the starting-point inventory, not an endorsement of the current shared-shell architecture:

| Area | Current state on `main` | Rebuild implication |
|---|---|---|
| Paper page | `paper/pages/dashboard.component.ts` is a 17-line wrapper around `BeeDashboardPageComponent`. | Replace it with Paper-owned composition; do not extend the wrapper. |
| Midnight page | `midnight/pages/dashboard.component.ts` is also a wrapper around `BeeDashboardPageComponent`. | Give Midnight its own composition while preserving its existing appearance. |
| Glass page | Also wraps the shared dashboard page. | Keep outside the Paper visual rebuild unless the new neutral contracts require a compatibility update. |
| Shared dashboard page | `packages/shared/dashboard-page.component.ts` is a single 17 KB component that renders the shell, sidebar, header, navigation and feature content. | Decompose its responsibilities; it cannot remain the shared visual dashboard. |
| Core application facade | `app.component.ts` is approximately 40 KB / 598 lines and combines application/session state, navigation descriptors, permission decisions, template controls and many dashboard actions. | Extract a presentation-neutral dashboard facade in a controlled way; avoid copying this state into template packages. |
| Base CSS | `base/base.css` is approximately 24 KB / 650 lines and includes `.bee-dash-shell`, `.bee-dash-sidebar`, `.bee-dash-header`, `.bee-dash-content` and navigation presentation. | Separate neutral mounting primitives from dashboard presentation. |
| Template runtime | `template-engine.service.ts` owns registration, selection, preview/install lifecycle, mode changes and active-surface synchronization. | Preserve this runtime; it should not own dashboard markup. |
| Package registration | `packages/index.ts` registers Midnight, Paper and the other packages. | Preserve stable manifest IDs, targets, slots and mode declarations. |
| Uno reference | `docs/uno.html` is approximately 287 KB / 618 lines; `docs/uno.css` is approximately 286 KB. | Inspect the actual reference structure and CSS layers before porting; do not assume all generated utility output is required unchanged. |
| Existing browser tests | `e2e/templates.spec.ts` asserts shared selectors such as `.bee-dash-main` and `.bee-dash-company-switcher`. | Replace structural assumptions with template contract assertions and Paper/Midnight-specific behavior tests. |
| Existing template docs | `docs/template-authoring.md` and `docs/tailwind-template-system.md` explicitly describe a shared visual shell and shared dashboard markup. | Reconcile these docs with the new independent-presentation contract as implementation lands. |

### Phase 0 conclusions

1. The current coupling is architectural: Paper and Midnight do not own their page composition; both delegate to the same shared dashboard page.
2. The shared component currently mixes shell rendering with feature composition. It is not safe to move wholesale into either template.
3. `AppComponent` is the current source of much of the state and behavior. Phase 1 must expose stable typed contracts without moving authorization or API responsibilities into templates.
4. The current E2E suite codifies the shared shell. It must evolve alongside the refactor; keeping those selectors as the acceptance contract would force the old architecture to remain.
5. The existing authoring and Tailwind documents are historical guidance that conflicts with the user's new architectural requirement. The clean rebuild contract in this document takes precedence and those documents must be updated during the relevant phase.

**Phase 0 gate:** inventory completed. The next permitted work is Phase 1: extract and test the headless Core contracts. No Paper visual implementation should begin before those contracts exist.
