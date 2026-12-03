import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = async (path: string) => readFile(new URL(path, import.meta.url), "utf8");

test("dashboard Profile is routed through the active dashboard template", async () => {
  const [app, engine, page] = await Promise.all([
    source("../apps/web/src/app/app.component.ts"),
    source("../apps/web/src/app/templates/template-engine.service.ts"),
    source("../apps/web/src/app/templates/packages/shared/dashboard-page.component.ts")
  ]);
  assert.match(app, /get dashboard\(\): boolean \{ return this\.path === '\/dashboard'/);
  assert.match(app, /profile: '\/dashboard\/profile'/);
  assert.match(app, /this\.activeSection === 'profile' \? 'profile\.profile'/);
  assert.match(engine, /pathname === '\/dashboard\/profile' \|\| pathname === '\/dashboard'/);
  assert.match(page, /BeeDashboardProfileComponent/);
  assert.match(page, /vm\.navigateSection\('profile'\)/);
  assert.match(page, /activeSection==='profile'/);
});

test("dashboard Profile uses only the authenticated account's own Bee Accounts endpoints", async () => {
  const [component, template] = await Promise.all([
    source("../apps/web/src/app/profile/dashboard-profile.component.ts"),
    source("../apps/web/src/app/profile/dashboard-profile.component.html")
  ]);
  assert.match(component, /this\.request\('\/accounts\/me'\)/);
  assert.match(component, /this\.request\('\/accounts\/me\/profile'/);
  assert.match(component, /authorization', 'Bearer ' \+ this\.accessToken/);
  assert.match(component, /tenantId/);
  assert.doesNotMatch(component, /personal-area/);
  assert.match(template, /Core Auth/);
  assert.match(template, /workspaceRole/);
  assert.match(component, /get createdAtLabel\(\): string/);
  assert.match(template, /Fecha de creación/);
  assert.doesNotMatch(template, /Identificador de identidad/);
});


test("dashboard Profile settles loading independently of workspace changes and publishes async state", async () => {
  const component = await source("../apps/web/src/app/profile/dashboard-profile.component.ts");
  assert.match(component, /if \(changes\['accessToken'\]\) void this\.load\(\)/);
  assert.doesNotMatch(component, /if \(changes\['accessToken'\] \|\| changes\['tenantId'\]\)/);
  assert.match(component, /constructor\(private readonly changeDetector: ChangeDetectorRef\)/);
  assert.match(component, /this\.changeDetector\.detectChanges\(\)/);
  assert.match(component, /if \(revision === this\.requestRevision\) \{\s*this\.loading = false;/);
});
