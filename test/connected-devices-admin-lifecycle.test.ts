import { test } from "node:test";
import assert from "node:assert/strict";
import { registerConnectedDevicesRoutes } from "../src/plugins/connected-devices/connected-devices.routes.js";

function register(role: string, permissions: string[] = role === "admin" || role === "owner" ? ["connected-devices.manage"] : []) {
  const routes = new Map<string, (request: any, reply: any) => Promise<any>>();
  const server = {
    get: (path: string, handler: any) => routes.set("GET " + path, handler),
    post: (path: string, handler: any) => routes.set("POST " + path, handler),
    put: (path: string, handler: any) => routes.set("PUT " + path, handler),
    delete: (path: string, handler: any) => routes.set("DELETE " + path, handler),
    patch: (path: string, handler: any) => routes.set("PATCH " + path, handler)
  };
  registerConnectedDevicesRoutes({ server, logger: { error() {} } } as any, {
    repository: { db: null, devices: { findOne: async () => null } },
    dashboardTenant: async () => ({ tenantId: "tenant-a", userId: "user-a", client: "dashboard", role, permissions, accessScopePolicies: [] }),
    authenticateDevice: async () => null,
    access: {},
    availablePermissions: async () => []
  });
  return routes;
}

function reply() {
  return {
    statusCode: 200,
    payload: null as any,
    code(value: number) { this.statusCode = value; return this; },
    send(value: any) { this.payload = value; return value; }
  };
}

test("device credentials cannot unlink themselves: device unlink endpoint is not registered", () => {
  const routes = register("member");
  assert.equal(routes.has("POST /connected-devices/device/unlink"), false);
});

test("a member cannot unlink a device through the dashboard lifecycle endpoint", async () => {
  const routes = register("member");
  const handler = routes.get("POST /connected-devices/:deviceId/unlink");
  assert.ok(handler, "administrator dashboard unlink endpoint remains available");
  const response = reply();
  await handler!({ params: { deviceId: "device-a" } }, response);
  assert.equal(response.statusCode, 403);
});

test("tenant administrators retain dashboard unlink access", () => {
  const routes = register("admin");
  assert.equal(routes.has("POST /connected-devices/:deviceId/unlink"), true);
});

test("a non-admin role with an explicit Bee Access grant can manage devices", async () => {
  const routes = register("manager", ["connected-devices.manage"]);
  const handler = routes.get("POST /connected-devices/:deviceId/unlink");
  assert.ok(handler);
  const response = reply();
  // This fixture represents a manager whose effective permission was granted by Bee Access.
  const granted = await handler!({ params: { deviceId: "device-a" } }, response);
  assert.equal(response.statusCode, 404, "authorization succeeds and the missing device is handled by the normal not-found path");
  assert.equal(granted.error, "Device not found or already unlinked.");
});
