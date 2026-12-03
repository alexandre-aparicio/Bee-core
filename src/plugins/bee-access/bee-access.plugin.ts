import { randomUUID } from "node:crypto";
import type { Collection, Db } from "mongodb";
import { appendTenantAuditEvent, ensureTenantAuditIndexes, type TenantAuditEvent } from "../../core/audit-log.js";
import { hasTenantPermissionForScope, type AccessScopePolicy, type AccessScopeType, type AccessPolicyEffect, type AccessPolicyPrincipalType } from "../../core/access-policy.js";
import { resolveTenantContext, activeTenantPluginPermissionSources, COMPANY_ROLE_PERMISSIONS, type CompanyRole } from "../../core/tenant-context.js";
import { composePermissionCatalog, CORE_PERMISSION_CATALOG } from "../../core/permission-catalog.js";
import type { BeePlugin } from "../../core/types.js";

const clean = (value: unknown, max = 160): string | undefined => {
  if (typeof value !== "string") return undefined;
  const result = value.trim();
  return result ? result.slice(0, max) : undefined;
};
const ROLE_PRINCIPALS = new Set(["admin", "manager", "member", "guest"]);
const SCOPE_TYPES = new Set<AccessScopeType>(["tenant", "organization", "unit"]);
const EFFECTS = new Set<AccessPolicyEffect>(["allow", "deny"]);
const PRINCIPAL_TYPES = new Set<AccessPolicyPrincipalType>(["membership_role", "custom_role", "user"]);
const MAX_ACTIVE_ACCESS_POLICIES = 500;

type PolicyBody = {
  principalType?: unknown;
  principalId?: unknown;
  permissionKey?: unknown;
  effect?: unknown;
  scopeType?: unknown;
  scopeId?: unknown;
};

export const beeAccessPlugin: BeePlugin = {
  manifest: {
    name: "bee-access",
    version: "0.1.0",
    description: "Central tenant access policies, role and permission catalog, and resource scopes.",
    dependencies: ["auth", "organizations", "bee-identity", "bee-relationships", "bee-organizations"],
    requiredServices: ["mongoDbName", "sessionIdSecret"],
    scope: "tenant",
    activationPolicy: "automatic",
    apiPrefixes: ["/access"]
  },
  async initialize(ctx) {
    const db: Db = ctx.mongoClient.db(String(ctx.config.mongoDbName ?? "bee_core"));
    const secret = String(ctx.config.sessionIdSecret ?? "");
    if (secret.length < 32) throw new Error("Bee Access requires the session resource ID secret.");
    const policies: Collection<AccessScopePolicy> = db.collection("access_scope_policies");
    const audit: Collection<TenantAuditEvent> = db.collection("tenant_audit_events");
    const memberships = db.collection<{ userId: string; tenantId: string; role: string; status: string }>("memberships");
    const customRoles = db.collection<{ id: string; tenantId: string; name: string; description?: string; permissions: string[]; mode?: string; createdAt: Date; updatedAt: Date }>("company_roles");
    const organizations = db.collection<{ id: string; tenantId: string; status: string; name: string }>("business_organizations");
    const units = db.collection<{ id: string; tenantId: string; organizationId: string; status: string; name: string }>("business_organization_units");

    await Promise.all([
      policies.createIndex({ id: 1 }, { unique: true, name: "access_scope_policy_id_unique" }),
      policies.createIndex({ tenantId: 1, status: 1, permissionKey: 1 }, { name: "access_scope_policy_permission_status" }),
      policies.createIndex({ tenantId: 1, principalType: 1, principalId: 1, status: 1 }, { name: "access_scope_policy_principal_status" }),
      policies.createIndex({ tenantId: 1, principalType: 1, principalId: 1, permissionKey: 1, effect: 1, scopeType: 1, scopeId: 1 }, { unique: true, partialFilterExpression: { status: "active" }, name: "access_scope_policy_active_unique" }),
      ensureTenantAuditIndexes(audit)
    ]);

    const authorize = async (request: any, reply: any, write = false) => {
      let claims: any;
      try { claims = await request.jwtVerify(); }
      catch { reply.code(401).send({ error: "Authentication required" }); return null; }
      if (claims?.client !== "dashboard" || typeof claims?.sub !== "string") {
        reply.code(403).send({ error: "Dashboard access required" }); return null;
      }
      const context = await resolveTenantContext(db, claims, {}, secret);
      if (!context?.tenantId || !context.userId) {
        reply.code(403).send({ error: "Active Tenant membership required" }); return null;
      }
      const permission = write ? "bee-access.write" : "bee-access.read";
      if (!hasTenantPermissionForScope(context, permission, { type: "tenant" })) {
        reply.code(403).send({ error: "Insufficient permission" }); return null;
      }
      if (write && context.role !== "owner" && context.role !== "super_admin") {
        reply.code(403).send({ error: "Only the Tenant owner can manage access policies" }); return null;
      }
      return context;
    };

    const permissionCatalog = async (tenantId: string) => composePermissionCatalog(await activeTenantPluginPermissionSources(db, tenantId));

    const normalizePolicy = async (body: PolicyBody, tenantId: string, actorId: string) => {
      const principalType = body.principalType;
      const principalId = clean(body.principalId, 120);
      const permissionKey = clean(body.permissionKey, 160);
      const effect = body.effect;
      const scopeType = body.scopeType;
      const scopeId = clean(body.scopeId, 120);
      if (!PRINCIPAL_TYPES.has(principalType as AccessPolicyPrincipalType) || !principalId || !permissionKey || !EFFECTS.has(effect as AccessPolicyEffect) || !SCOPE_TYPES.has(scopeType as AccessScopeType)) {
        throw new Error("principalType, principalId, permissionKey, effect and scopeType are required and must be valid");
      }
      if (!(await permissionCatalog(tenantId)).some(item => item.key === permissionKey)) throw new Error("Permission key is not registered for this Tenant");

      if (principalType === "membership_role" && !ROLE_PRINCIPALS.has(principalId)) {
        throw new Error("Only admin, manager, member and guest roles can receive scoped policies");
      }
      if (principalType === "custom_role") {
        const role = await customRoles.findOne({ tenantId, id: principalId, mode: { $ne: "restriction" } });
        if (!role) throw new Error("Active grant custom role not found in this Tenant");
      }
      if (principalType === "user") {
        const membership = await memberships.findOne({ tenantId, userId: principalId, status: "active", role: { $nin: ["owner", "super_admin"] } });
        if (!membership) throw new Error("Active non-owner Tenant membership not found");
      }

      let organizationId: string | undefined;
      if (scopeType === "tenant") {
        if (scopeId) throw new Error("Tenant-wide scope must not include scopeId");
      } else if (scopeType === "organization") {
        if (!scopeId) throw new Error("Organization scope requires scopeId");
        const organization = await organizations.findOne({ tenantId, id: scopeId, status: "active" });
        if (!organization) throw new Error("Active business organization not found in this Tenant");
        organizationId = organization.id;
      } else {
        if (!scopeId) throw new Error("Unit scope requires scopeId");
        const unit = await units.findOne({ tenantId, id: scopeId, status: "active" });
        if (!unit) throw new Error("Active organization unit not found in this Tenant");
        const organization = await organizations.findOne({ tenantId, id: unit.organizationId, status: "active" });
        if (!organization) throw new Error("The unit's business organization is not active in this Tenant");
        organizationId = unit.organizationId;
      }

      return {
        principalType: principalType as AccessPolicyPrincipalType,
        principalId,
        permissionKey,
        effect: effect as AccessPolicyEffect,
        scopeType: scopeType as AccessScopeType,
        ...(scopeId ? { scopeId } : {}),
        ...(organizationId ? { organizationId } : {}),
        updatedBy: actorId
      };
    };

    const auditChange = async (tenantId: string, actorId: string, action: string, policy: AccessScopePolicy) => {
      await appendTenantAuditEvent(audit, {
        id: randomUUID(), tenantId, actorId, action: "resource.access.updated", outcome: "success",
        resourceType: "access_scope_policy", resourceId: policy.id,
        metadata: { change: action, principalType: policy.principalType, principalId: policy.principalId, permissionKey: policy.permissionKey, effect: policy.effect, scopeType: policy.scopeType, scopeId: policy.scopeId ?? "" },
        occurredAt: new Date()
      });
    };

    ctx.server.get("/access/health", async () => ({ status: "ok", module: "bee-access", version: "0.1.0" }));

    ctx.server.get("/access/permissions", async (request: any, reply: any) => {
      const context = await authorize(request, reply);
      if (!context) return;
      const catalog = await permissionCatalog(context.tenantId);
      const policy = await db.collection<{ id: string; tenantAssignablePermissions: string[] }>("platform_permission_policies").findOne({ id: "global" });
      const tenantAssignablePermissions = Array.isArray(policy?.tenantAssignablePermissions)
        ? policy.tenantAssignablePermissions
        : catalog.filter(item => item.customRoleAssignable).map(item => item.key);
      return { catalog, tenantAssignablePermissions, effectivePermissions: context.permissions };
    });

    ctx.server.get("/access/roles", async (request: any, reply: any) => {
      const context = await authorize(request, reply);
      if (!context) return;
      const tenant = await db.collection<{ id: string; kind?: string }>("tenants").findOne({ id: context.tenantId });
      const roleKeys: CompanyRole[] = tenant?.kind === "super"
        ? ["super_admin", "owner", "admin", "manager", "member", "guest"]
        : ["owner", "admin", "manager", "member", "guest"];
      const labels: Record<CompanyRole, string> = { super_admin: "Super Admin", owner: "Owner", admin: "Admin", manager: "Manager", member: "Member", guest: "Guest" };
      const descriptions: Record<CompanyRole, string> = {
        super_admin: "Protected global platform authority; never delegated to tenant members.",
        owner: "Protected Tenant owner with full organization and access administration.",
        admin: "Tenant administrator within Core-enforced permissions.",
        manager: "Operational manager with delegated permissions and optional resource scopes.",
        member: "Standard Tenant member.",
        guest: "Restricted read-only Tenant membership."
      };
      const rows = await customRoles.find({ tenantId: context.tenantId }).sort({ name: 1 }).toArray();
      return {
        systemRoles: roleKeys.map(role => ({ key: role, label: labels[role], protected: role === "super_admin" || role === "owner", description: descriptions[role], permissions: COMPANY_ROLE_PERMISSIONS[role] })),
        customRoles: rows.map(role => ({ id: role.id, name: role.name, description: role.description, permissions: role.permissions, mode: role.mode ?? "grant", createdAt: role.createdAt, updatedAt: role.updatedAt }))
      };
    });

    ctx.server.get("/access/policies", async (request: any, reply: any) => {
      const context = await authorize(request, reply);
      if (!context) return;
      const rows = await policies.find({ tenantId: context.tenantId, status: "active" }).sort({ updatedAt: -1 }).limit(500).toArray();
      return { policies: rows.map(({ id, principalType, principalId, permissionKey, effect, scopeType, scopeId, organizationId, createdAt, updatedAt }) => ({ id, principalType, principalId, permissionKey, effect, scopeType, scopeId, organizationId, createdAt, updatedAt })) };
    });

    ctx.server.post<{ Body: PolicyBody }>("/access/policies", async (request, reply) => {
      const context = await authorize(request, reply, true);
      if (!context) return;
      let normalized: Awaited<ReturnType<typeof normalizePolicy>>;
      try { normalized = await normalizePolicy(request.body ?? {}, context.tenantId, context.userId); }
      catch (error) { return reply.code(400).send({ error: error instanceof Error ? error.message : "Invalid access policy" }); }
      const activePolicyCount = await policies.countDocuments({ tenantId: context.tenantId, status: "active" });
      if (activePolicyCount >= MAX_ACTIVE_ACCESS_POLICIES) return reply.code(409).send({ error: "This Tenant has reached the active access policy limit" });
      const now = new Date();
      const policy: AccessScopePolicy = { id: randomUUID(), tenantId: context.tenantId, ...normalized, status: "active", createdBy: context.userId, createdAt: now, updatedAt: now };
      try { await policies.insertOne(policy); }
      catch (error: any) { if (error?.code === 11000) return reply.code(409).send({ error: "An active policy with the same principal, permission, effect and scope already exists" }); throw error; }
      await auditChange(context.tenantId, context.userId, "created", policy);
      return reply.code(201).send({ policy: { id: policy.id, principalType: policy.principalType, principalId: policy.principalId, permissionKey: policy.permissionKey, effect: policy.effect, scopeType: policy.scopeType, scopeId: policy.scopeId, organizationId: policy.organizationId, status: policy.status } });
    });

    ctx.server.put<{ Params: { policyId: string }; Body: PolicyBody }>("/access/policies/:policyId", async (request, reply) => {
      const context = await authorize(request, reply, true);
      if (!context) return;
      const policyId = clean(request.params.policyId, 120);
      if (!policyId) return reply.code(400).send({ error: "Invalid policyId" });
      const existing = await policies.findOne({ tenantId: context.tenantId, id: policyId, status: "active" });
      if (!existing) return reply.code(404).send({ error: "Active access policy not found" });
      let normalized: Awaited<ReturnType<typeof normalizePolicy>>;
      try { normalized = await normalizePolicy(request.body ?? {}, context.tenantId, context.userId); }
      catch (error) { return reply.code(400).send({ error: error instanceof Error ? error.message : "Invalid access policy" }); }
      const updatedAt = new Date();
      const unset: Record<string, ""> = {};
      if (!normalized.scopeId) unset.scopeId = "";
      if (!normalized.organizationId) unset.organizationId = "";
      let matchedCount = 0;
      try {
        const result = await policies.updateOne(
          { tenantId: context.tenantId, id: policyId, status: "active" },
          { $set: { ...normalized, updatedAt }, ...(Object.keys(unset).length ? { $unset: unset } : {}) }
        );
        matchedCount = result.matchedCount;
      } catch (error: any) {
        if (error?.code === 11000) return reply.code(409).send({ error: "An active policy with the same principal, permission, effect and scope already exists" });
        throw error;
      }
      if (!matchedCount) return reply.code(404).send({ error: "Active access policy not found" });
      const updated: AccessScopePolicy = { ...existing, ...normalized, ...(normalized.scopeId ? {} : { scopeId: undefined }), ...(normalized.organizationId ? {} : { organizationId: undefined }), updatedAt };
      await auditChange(context.tenantId, context.userId, "updated", updated);
      return { policy: { id: updated.id, principalType: updated.principalType, principalId: updated.principalId, permissionKey: updated.permissionKey, effect: updated.effect, scopeType: updated.scopeType, scopeId: updated.scopeId, organizationId: updated.organizationId, status: updated.status } };
    });

    ctx.server.delete<{ Params: { policyId: string } }>("/access/policies/:policyId", async (request, reply) => {
      const context = await authorize(request, reply, true);
      if (!context) return;
      const policyId = clean(request.params.policyId, 120);
      if (!policyId) return reply.code(400).send({ error: "Invalid policyId" });
      const disabledAt = new Date();
      const updated = await policies.findOneAndUpdate(
        { tenantId: context.tenantId, id: policyId, status: "active" },
        { $set: { status: "disabled", updatedAt: disabledAt, updatedBy: context.userId } },
        { returnDocument: "after", includeResultMetadata: false }
      );
      if (!updated) return reply.code(404).send({ error: "Active access policy not found" });
      await auditChange(context.tenantId, context.userId, "disabled", updated);
      return { policy: { id: updated.id, status: updated.status, updatedAt: updated.updatedAt } };
    });

    ctx.logger.info("Bee Access initialized: tenant roles, permissions and resource scopes ready.");
  }
};
