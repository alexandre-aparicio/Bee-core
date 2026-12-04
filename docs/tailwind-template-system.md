# Bee-Core Tailwind CSS and template-system architecture

**Status:** architecture baseline for the Tailwind adoption work  
**Scope:** `apps/web` dashboard and built-in dashboard templates `midnight` and `paper`  
**Out of scope:** backend, plugin APIs, public-site templates (Aurora, Editorial, Studio), Glass visual redesign, tenant data and authorization behavior.

## 1. Current architecture (verified on main)

- Angular 22.2.7 application built with Angular's application builder through Native Federation.
- Dashboard template selection is owned by `BeeTemplateEngine` in `src/app/templates/template-engine.service.ts`.
- The engine selects a template and appearance mode by setting semantic `data-bee-*` attributes on the document and template host. It does not instantiate a different dashboard feature implementation for each visual theme.
- Built-in manifests are registered in `src/app/templates/packages/index.ts`. Midnight and Paper are built-in dashboard templates.
- Each dashboard template has a standalone Angular layout host with `ViewEncapsulation.None`, a package `styles.css`, a package `tokens.css`, and the shared `core/appearance-modes.css`.
- `base/base.css` owns the shared dashboard structure and common component styling. It already contains the shared shell, sidebar, header, content region, navigation states, cards, and responsive drawer behavior.
- `base/tokens.contract.css` is the semantic token contract. Package token files provide light and dark values for the contract.
- The web package currently has no direct Bootstrap, Tailwind, or Angular Material dependency. Its visual system is custom CSS plus Bee semantic tokens and Angular components.
- Existing checks include `check:template-tokens`, `audit:styles`, `lint:styles`, and the Angular production build.

## 2. Target architecture

Tailwind is an authoring utility layer, not a replacement for Angular, Bee components, or the template engine.

1. Angular remains responsible for behavior, routing, forms, accessibility semantics, and component lifecycle.
2. Bee Angular components remain the reusable functional component layer.
3. Tailwind utilities are compiled at build time and used for layout, spacing, responsive behavior, alignment, and small visual composition.
4. Bee semantic CSS variables remain the only source of template-dependent palette, typography, borders, radii, shadows, and surface colors.
5. The template engine continues to select a manifest and set `data-bee-template` / appearance attributes. It must not dynamically load a second CSS framework or change plugin runtime behavior.
6. Shared dashboard structure belongs in `base/base.css` and shared Angular components. Template-specific differences belong in package token files and narrowly scoped package CSS.

## 3. Tailwind integration requirements

Use Tailwind CSS v4 with its official PostCSS integration, pinned to compatible versions in `apps/web/package.json` and `apps/web/package-lock.json`.

- Configure the PostCSS plugin explicitly for the Angular application build.
- Import Tailwind once from the main application stylesheet, after the Bee token contract and package token files have been loaded in the build's global style order.
- Restrict source scanning to the web application's source tree and any explicitly supported shared frontend source. Do not scan backend or generated output.
- Keep generated utility output in the main Angular application bundle. Do not add Tailwind to the connected-device or time-tracking remote builds unless those remotes explicitly adopt the same design contract.
- Avoid a second CSS reset/preflight: disable Tailwind Preflight so existing Bee base styles and plugin component assumptions are not reset.
- Do not use Tailwind's default palette for product UI. Use semantic utilities that reference Bee variables (for example `bg-[var(--bee-surface)]`, `text-[var(--bee-text)]`, `border-[var(--bee-border)]`) or define a small semantic theme mapping.
- Avoid dynamically assembled utility class names. Use complete literal class strings or a safelist for finite runtime variants.
- Keep Tailwind utilities out of global plugin behavior selectors. Prefer classes on the owning Angular component's markup.
- Establish deterministic CSS ordering: Bee token contract and theme tokens first, shared structural CSS next, Tailwind utilities after the base layer, and narrowly scoped compatibility overrides last. Confirm Angular's emitted CSS order in the production build.

## 4. Reuse strategy for Midnight and Paper

Midnight and Paper already use the same Angular dashboard layout and shared structural stylesheet. Preserve that reuse rather than duplicating either template.

- Keep one shared dashboard shell, sidebar, header, navigation, content container, responsive drawer, and shared component primitives.
- Keep both manifests and their current IDs, target, slots, appearance modes, and defaults stable.
- Keep Midnight as the normative dark appearance and Paper as the normative light appearance; both continue to support their existing light/dark mode toggle.
- Move any genuinely duplicated structural rules into `base/base.css` or shared Bee component styles.
- Keep only visual tokens and small package-specific refinements in `midnight/tokens.css`, `paper/tokens.css`, and their package `styles.css`.
- Never hard-code a template palette into Tailwind configuration or component markup. Use Bee tokens so the same component automatically follows Midnight or Paper.
- Preserve the existing `html[data-bee-active-template]` selector path as well as package-host selectors; it supports surfaces where the host is not yet mounted.
- Keep CSS selectors scoped to the dashboard host or semantic component classes to prevent public pages and remote plugins from being unintentionally restyled.

## 5. Migration sequence

1. Add this architecture contract and record the current baseline.
2. Add and lock Tailwind/PostCSS dependencies; configure the Angular build with the prefixed v4 theme/utilities entry points. The initial integration imports only `theme.css` and `utilities.css`, so Preflight is not included.
3. Add a build-time utility contract fixture and `check:tailwind` production-bundle assertion for prefixed utilities, Bee semantic tokens, responsive variants, and absence of Preflight.
4. Extend style audits to detect accidental palette literals, unsafe dynamic class construction, and duplicated resets.
5. Refactor one representative shared dashboard component to semantic Tailwind utilities while preserving Bee tokens.
6. Migrate remaining shared dashboard primitives incrementally; do not mechanically convert all CSS.
7. Reduce Midnight and Paper package CSS to token-driven differences and necessary refinements.
8. Validate both templates in light and dark modes, including responsive navigation, forms, tables, dialogs, focus states, and plugin-host content.
9. Run package install validation, Angular production build, template token checks, style audit/lint, unit tests, and Playwright E2E tests.
10. Run `npm run check:tailwind` after the production build, then open a PR; merge only after all required CI checks pass. Production deployment is a separate operation.

## 6. Required regression checks

- Tailwind utilities are present in the production CSS bundle and responsive variants work.
- No Tailwind Preflight reset is emitted.
- Both template manifests remain registered and selectable.
- Midnight and Paper each define every required token for every declared appearance mode.
- Changing dashboard template/mode updates the semantic variables without changing feature markup or behavior.
- Public templates and remote plugin bundles do not receive unintended Tailwind resets or global utility styles.
- Existing dashboard routes, profile, organization/company, template manager, plugin navigation, and permission-gated navigation continue to work.
- Mobile drawer open/close, overlay, scroll, and fixed header behavior remain intact.
- CSS style audit and lint pass without broad allowlisting.

## 7. Acceptance criteria

The work is complete only when dependency installation is reproducible from the committed lockfile, the Angular production build succeeds, all relevant automated tests pass, and Midnight/Paper share the same structural component implementation while retaining their distinct visual identities. A source change without these checks is not considered validated or production-ready.
