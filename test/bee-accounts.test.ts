import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("Bee Accounts remains an adapter over Core Auth and tenant-scoped Bee Identity", async () => {
  const source = await readFile(new URL("../src/plugins/bee-accounts/bee-accounts.plugin.ts", import.meta.url), "utf8");
  assert.match(source, /db\.collection\("users"\)/, "Core Auth users remain the account source");
  assert.match(source, /db\.collection\("identity_parties"\)/, "person identities are owned by Bee Identity");
  assert.match(source, /account_identity_links/);
  assert.match(source, /for await \(const membership of memberships\.find\(\{ status: "active" \}\)/, "existing active account memberships are backfilled");
  assert.match(source, /claims\?\.client !== "dashboard"/);
  assert.match(source, /bee-accounts\.read/);
  assert.match(source, /bee-accounts\.write/);
  assert.doesNotMatch(source, /passwordHash\s*[:=]/, "Bee Accounts must not own or modify credentials");
  assert.doesNotMatch(source, /request\.body\?\.userId/, "callers cannot select another account");
});

test("Bee Accounts is registered as an automatic non-purchasable system module", async () => {
  const [runtime, registry, packageBuilder] = await Promise.all([
    readFile(new URL("../src/index.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/plugins/plugin-manifest-registry.ts", import.meta.url), "utf8"),
    readFile(new URL("../scripts/build-plugin-packages.mjs", import.meta.url), "utf8")
  ]);
  assert.match(runtime, /plugins\.register\(beeAccountsPlugin\)/);
  assert.match(registry, /id: "bee-accounts"[\s\S]*?purchasable: false[\s\S]*?system: true[\s\S]*?activationPolicy: "automatic"/);
  assert.doesNotMatch(packageBuilder, /id: "bee-accounts"/, "Bee Accounts is registered in Core and must not be built as a tenant ZIP");
});
