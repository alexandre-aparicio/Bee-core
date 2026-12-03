import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../src/plugins/teams/teams.plugin.ts", import.meta.url), "utf8");

test("Teams delegates read and management authorization to Bee Access", () => {
  assert.match(source, /import \{ hasTenantPermissionForScope \} from "\.\.\/\.\.\/core\/access-policy\.js"/);
  assert.match(source, /hasTenantPermissionForScope\(tenant,"members\.read",\{type:"tenant"\}\)/);
  assert.match(source, /hasTenantPermissionForScope\(tenant,"members\.manage",\{type:"tenant"\}\)/);
  assert.doesNotMatch(source, /hasTenantPermission\(/, "Teams must not keep a parallel legacy permission evaluator");
});

test("Teams persistence and tenant boundaries remain intact after Bee Access integration", () => {
  for (const collection of ["company_teams", "company_team_members", "team_app_assignments", "resource_access_policies"]) {
    assert.ok(source.includes('"' + collection + '"'), collection + " collection must be preserved");
  }
  assert.match(source, /companyScope\(tenant,req\.params\.companyId,reply\)/, "company routes remain restricted to the active tenant");
  assert.match(source, /db\.collection\("memberships"\)\.find\(\{tenantId:tenant\.tenantId,status:"active",userId:/, "team members must remain active tenant members");
  assert.match(source, /teamGrants/);
  assert.match(source, /userOverrides/);
  assert.match(source, /evaluateResourceAccess|resource_access_policies/);
});
