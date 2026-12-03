import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

test("Time Tracking Connected exposes the device history and correction workflow", async () => {
  const root = process.cwd();
  const plugin = await readFile(resolve(root, "src/plugins/time-tracking-connected/time-tracking-connected.plugin.ts"), "utf8");
  const manifest = await readFile(resolve(root, "src/plugins/time-tracking-connected/plugin.manifest.ts"), "utf8");
  const packages = await readFile(resolve(root, "scripts/build-plugin-packages.mjs"), "utf8");

  assert.match(plugin, /\/time-tracking-connected\/device\/status/);
  assert.match(plugin, /time-tracking-connected\.clock-in"[\s\S]*?time-tracking-connected\.clock-out"[\s\S]*?"clock"/,
    "status must be authorized by either clock permission, not by records.read");
  assert.match(plugin, /\/time-tracking-connected\/device\/clock-in/);
  assert.match(plugin, /\/time-tracking-connected\/device\/clock-out/);
  assert.match(plugin, /\/time-tracking-connected\/device\/sessions/);
  assert.match(plugin, /\/time-tracking-connected\/device\/sessions\/:sessionId/);
  assert.match(plugin, /\/time-tracking-connected\/device\/corrections/);
  assert.match(plugin, /handlers\.myCorrections/);
  assert.match(plugin, /handlers\.requestCorrection/);
  assert.match(plugin, /userId: device\.ownerUserId/);
  assert.match(plugin, /resolveTenantUserContext\(device\.tenantId, device\.ownerUserId\)/, "device actions must resolve the linked owner rather than trust the device or a fixed role");
  assert.match(plugin, /time-tracking\.read/);
  assert.match(plugin, /time-tracking\.clock/);
  assert.doesNotMatch(plugin, /allowedRoles|membership\?\.role/, "fixed membership-role allowlists must not authorize device actions");
  assert.match(plugin, /source: "android"/);
  assert.match(manifest, /time-tracking-connected\.corrections\.request/);
  assert.match(manifest, /version: "0\.1\.4"/);
  assert.match(packages, /id: "time-tracking-connected"[^\n]*version: "0\.1\.4"/);
});
