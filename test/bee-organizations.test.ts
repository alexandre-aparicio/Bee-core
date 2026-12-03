import test from "node:test";
import assert from "node:assert/strict";
import { isValidOrganizationRole, isValidOrganizationUnitKind, parseOrganizationDate } from "../src/plugins/bee-organizations/bee-organizations.plugin.js";

test("Bee Organizations validates unit kinds and membership roles", () => {
  for (const kind of ["department", "division", "branch", "team"]) assert.equal(isValidOrganizationUnitKind(kind), true);
  for (const kind of ["company", "tenant", "unknown", null]) assert.equal(isValidOrganizationUnitKind(kind), false);
  for (const role of ["employee", "manager", "director", "owner", "representative"]) assert.equal(isValidOrganizationRole(role), true);
  for (const role of ["admin", "super_admin", "member", null]) assert.equal(isValidOrganizationRole(role), false);
});

test("Bee Organizations accepts valid ISO dates and rejects normalized or malformed dates", () => {
  assert.equal(parseOrganizationDate("2026-12-03")?.toISOString(), "2026-12-03T00:00:00.000Z");
  assert.equal(parseOrganizationDate("2026-12-03T10:15:00Z")?.toISOString(), "2026-12-03T10:15:00.000Z");
  for (const value of ["2026-02-30", "03/12/2026", "2026-12-03T10:15:00", "2026-12-03T10:15:00+99:00", "", 123]) assert.equal(parseOrganizationDate(value), null);
});
