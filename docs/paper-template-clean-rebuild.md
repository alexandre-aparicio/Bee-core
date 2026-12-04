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
