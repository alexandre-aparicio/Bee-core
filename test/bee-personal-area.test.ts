import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("Bee Personal Area is public-client-only and resolves only the caller's linked identity", async () => {
  const source = await readFile(new URL("../src/plugins/bee-personal-area/bee-personal-area.plugin.ts", import.meta.url), "utf8");
  assert.match(source, /claims\?\.client!=="public"/);
  assert.match(source, /resolveTenantContext\(db,claims/);
  assert.match(source, /account_identity_links/);
  assert.match(source, /bee-personal-area\.read/);
  assert.match(source, /bee-personal-area\.write/);
  assert.match(source, /fromPartyId:auth\.person\.id/);
  assert.match(source, /patch\("\/personal-area\/profile"/);
  assert.match(source, /parties\.updateOne\(\{tenantId:auth\.tenantId,id:auth\.person\.id/);
  assert.doesNotMatch(source, /request\.body\?\.userId|request\.body\?\.personPartyId/);
});

test("Bee Personal Area preference inputs are constrained and validated", async () => {
  const source = await readFile(new URL("../src/plugins/bee-personal-area/bee-personal-area.plugin.ts", import.meta.url), "utf8");
  assert.match(source, /locale!=="es"&&locale!=="en"/);
  assert.match(source, /validTimeZone\(timeZone\)/);
  assert.match(source, /typeof emailNotifications!=="boolean"/);
});

test("Bee Personal Area strips control characters from user-editable fields", async () => {
  const source = await readFile(new URL("../src/plugins/bee-personal-area/bee-personal-area.plugin.ts", import.meta.url), "utf8");
  assert.ok(source.includes(String.raw`replace(/[\u0000-\u001f\u007f]/g,"")`));
});
