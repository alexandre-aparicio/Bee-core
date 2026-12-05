# Bee Native

Bee Native is a built-in dashboard template with its own standalone layout and page implementation.

## Independence rules

- Must not import Paper, Midnight, or the shared dashboard page.
- Must not load Paper/Midnight stylesheets, appearance-mode styles, or visual components.
- Tailwind 4 prefixed utilities (`tw:`) remain the permanent styling foundation.
- The `native-` CSS classes are additive composition primitives; they must never replace Tailwind utilities or recreate Tailwind.
- Do not use `@apply` to rebuild utility classes.
- It may consume the neutral AppComponent session/navigation actions as an integration boundary.

## Styling architecture

- `styles/native.css`: template-level design tokens and shared primitives (`native-surface`, `native-divider`, `native-avatar`, `native-menu`, `native-menu-item`, `native-muted`, `native-focus`).
- `components/user-dropdown/user-dropdown.component.css`: layout and component-specific classes (`native-user-dropdown`, `native-user-trigger`, `native-user-panel`, `native-user-identity`, `native-user-actions`, `native-user-action`).
- Each future component owns its own CSS file and may compose shared primitives without reaching into another component's stylesheet.

The first implementation intentionally contains only the empty header and user dropdown. The common stylesheet is loaded by the Bee Native layout and scoped by its `data-bee-template="bee-native"` host.
