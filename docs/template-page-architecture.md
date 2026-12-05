# Template page architecture

Bee-core is one application with selectable presentation packages. A template is not a second application and must not reimplement the application runtime.

## Ownership

### Application Core
- Owns the authenticated application lifecycle, route state, navigation actions, user/session context and permission decisions.
- Owns neutral feature contracts, data services, validation and shared business behavior.
- Does not own template-specific page markup, visual components, tokens or CSS.

### Feature/page behavior
- A feature has one neutral data and behavior contract.
- Shared behavior belongs in Core feature services/controllers, not duplicated in each template.
- A page is an independently mountable page component. It receives the application context and consumes the feature contract.
- Pages must not depend on Dashboard or on another page component.

### Template package
- Owns the application shell composition (header, sidebar and template-specific navigation presentation).
- Owns its own page components and their HTML/CSS.
- May present the same feature differently from another template.
- Must not import another template's visual components or styles.
- Must not copy API, validation, permissions or business logic into page components.

## Profile as the reference implementation

Profile is the first reference feature:

- `BeeProfileService` owns the account-profile API contract, loading/saving, validation and request de-duplication.
- `BeeProfileController` owns neutral profile state and shared derived identity values.
- Nebula and Native each own a separate Profile component, template and presentation.
- The Core profile frame is deliberately not used by these templates: page composition and styling remain template-owned.
- Each template's Profile page owns its own controller instance. Native's shell also uses the same neutral controller for its user-menu identity; the shared Profile service provides cache and in-flight request de-duplication, so the two consumers do not need to share a visual component or page instance.

## Current page composition

Both packages now mount Profile, Account Settings and Activity as independent page components. The package dashboard component is a shell/composition boundary: it owns the selected template's chrome and chooses which page component to mount. It must not contain the page's full markup or business logic.

When adding a feature such as Calendar, Resources or Bookings:

1. Implement its neutral contract, service, permissions and behavior once in Core.
2. Add an independent page component for each supported template, with template-owned markup and styling.
3. Register that page in the package shell's route-to-page composition.
4. Keep navigation decisions and authorization in Core; keep visual presentation in the template.
5. Do not make a new copy of the whole application shell for the feature.

## Boundaries to preserve

- Native, Nebula, Paper and Midnight remain visually independent.
- Reuse neutral behavior and data contracts, not visual shells or CSS.
- A page may use its template's UI primitives, but it must not import another page's styles.
- Keep page TypeScript focused on page-specific interaction and composition. Use external HTML and CSS files for substantial templates.
