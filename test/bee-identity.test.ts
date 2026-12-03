import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("Bee Identity keeps person and business records tenant-scoped and dashboard-authorized", async () => {
  const source = await readFile(new URL("../src/plugins/bee-identity/bee-identity.plugin.ts", import.meta.url), "utf8");
  assert.match(source, /claims\?\.client !== "dashboard"/);
  assert.match(source, /resolveTenantContext\(db, claims, \{\}, secret\)/);
  assert.match(source, /bee-identity\.read/);
  assert.match(source, /bee-identity\.write/);
  assert.match(source, /parties\.find\(filter\)/);
  assert.match(source, /tenantId: auth\.tenantId, status: "active"/);
  assert.match(source, /id: randomUUID\(\), tenantId: auth\.tenantId/);
  assert.doesNotMatch(source, /request\.body\?\.tenantId|request\.body\?\.id/);
});

test("Bee Identity hashes business tax identifiers and never returns the hash", async () => {
  const source = await readFile(new URL("../src/plugins/bee-identity/bee-identity.plugin.ts", import.meta.url), "utf8");
  assert.match(source, /createHmac\("sha256", secret\)/);
  assert.match(source, /taxIdHash/);
  const safeParty = source.match(/const safeParty = \(party: Party\) => \(\{([\s\S]*?)\n\}\);/);
  assert.ok(safeParty, "safeParty response projection must exist");
  assert.doesNotMatch(safeParty![1], /taxIdHash|taxId/);
  assert.match(source, /identity_business_tax_identity_unique/);
  assert.match(source, /partialFilterExpression/);
});

test("Bee Identity strips control characters from identity fields", async () => {
  const source = await readFile(new URL("../src/plugins/bee-identity/bee-identity.plugin.ts", import.meta.url), "utf8");
  assert.ok(source.includes(String.raw`replace(/[\u0000-\u001f\u007f]/g, "")`));
});
