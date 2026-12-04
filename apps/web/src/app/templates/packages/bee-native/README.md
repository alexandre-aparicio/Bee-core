# Bee Native

Bee Native is a built-in dashboard template with its own standalone layout and page implementation.

## Independence rules

- Must not import Paper, Midnight, or the shared dashboard page.
- Must not load Paper/Midnight stylesheets, appearance-mode styles, or visual components.
- Visual styling uses the application's prefixed native Tailwind utility output only (`tw:` classes).
- It may consume the neutral AppComponent session/navigation actions as an integration boundary.

The first implementation intentionally contains only an empty header and the user avatar dropdown.
