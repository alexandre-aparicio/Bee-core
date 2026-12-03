import type { BeePlugin } from "../../core/types.js";
import type { Collection, Db } from "mongodb";
import { randomUUID } from "node:crypto";
import { resolveTenantContext, type TenantContext } from "../../core/tenant-context.js";
import { hasTenantPermissionForScope } from "../../core/access-policy.js";

type Party = { id: string; tenantId: string; type: "person" | "business"; status: string; displayName: string };
type BusinessOrganization = {
  id: string; tenantId: string; businessPartyId: string; name: string; status: "active" | "archived";
  createdAt: Date; updatedAt: Date; createdBy: string;
};
type OrganizationUnit = {
  id: string; tenantId: string; organizationId: string; parentUnitId?: string;
  name: string; code?: string; kind: "department" | "division" | "branch" | "team";
  status: "active" | "archived"; createdAt: Date; updatedAt: Date; createdBy: string;
};
type OrganizationMembership = {
  id: string; tenantId: string; organizationId: string; personPartyId: string;
  unitId?: string; relationshipId: string; role: "employee" | "manager" | "director" | "owner" | "representative";
  title?: string; status: "active" | "ended"; validFrom: Date; createdAt: Date; updatedAt: Date;
  createdBy: string; endedAt?: Date; endedBy?: string;
};

const clean = (value: unknown, max = 160): string | undefined => {
  if (typeof value !== "string") return undefined;
  const result = value.trim();
  return result ? result.slice(0, max) : undefined;
};
export function parseOrganizationDate(value: unknown): Date | null {
  if (typeof value !== "string" || value.length > 40) return null;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const dateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value);
  if (!dateOnly && !dateTime) return null;
  const date = new Date(dateOnly ? value + "T00:00:00.000Z" : value);
  if (!Number.isFinite(date.getTime())) return null;
  if (dateOnly && date.toISOString().slice(0, 10) !== value) return null;
  return date;
}
export function isValidOrganizationUnitKind(value: unknown): value is OrganizationUnit["kind"] {
  return value === "department" || value === "division" || value === "branch" || value === "team";
}
export function isValidOrganizationRole(value: unknown): value is OrganizationMembership["role"] {
  return value === "employee" || value === "manager" || value === "director" || value === "owner" || value === "representative";
}

export const beeOrganizationsPlugin: BeePlugin = {
  manifest: {
    name: "bee-organizations", version: "0.1.0",
    description: "Formal structures for real-world businesses: departments, locations, teams and people assignments, separate from Bee-Core Tenants.",
    dependencies: ["auth", "organizations", "bee-identity", "bee-relationships"],
    requiredServices: ["mongoDbName", "sessionIdSecret"], scope: "tenant",
    activationPolicy: "automatic", apiPrefixes: ["/business-organizations"]
  },
  async initialize(ctx) {
    const db: Db = ctx.mongoClient.db(String(ctx.config.mongoDbName ?? "bee_core"));
    const secret = String(ctx.config.sessionIdSecret ?? "");
    if (secret.length < 32) throw new Error("Bee Organizations requires the session resource ID secret.");
    const organizations: Collection<BusinessOrganization> = db.collection("business_organizations");
    const units: Collection<OrganizationUnit> = db.collection("business_organization_units");
    const memberships: Collection<OrganizationMembership> = db.collection("business_organization_memberships");
    const parties: Collection<Party> = db.collection("identity_parties");
    const relationships = db.collection("identity_relationships");

    await Promise.all([
      organizations.createIndex({ id: 1 }, { unique: true, name: "business_org_id_unique" }),
      organizations.createIndex({ tenantId: 1, businessPartyId: 1 }, { unique: true, name: "business_org_party_unique" }),
      organizations.createIndex({ tenantId: 1, status: 1, updatedAt: -1 }, { name: "business_org_tenant_status_updated" }),
      units.createIndex({ id: 1 }, { unique: true, name: "business_org_unit_id_unique" }),
      units.createIndex({ tenantId: 1, organizationId: 1, parentUnitId: 1, name: 1 }, { unique: true, partialFilterExpression: { status: "active" }, name: "business_org_unit_active_name_unique" }),
      units.createIndex({ tenantId: 1, organizationId: 1, status: 1 }, { name: "business_org_unit_tree" }),
      memberships.createIndex({ id: 1 }, { unique: true, name: "business_org_membership_id_unique" }),
      memberships.createIndex({ tenantId: 1, organizationId: 1, personPartyId: 1, status: 1 }, { name: "business_org_membership_person_status" }),
      memberships.createIndex({ tenantId: 1, relationshipId: 1 }, { unique: true, partialFilterExpression: { status: "active" }, name: "business_org_membership_relationship_active_unique" })
    ]);

    const authorize = async (request: any, reply: any, write = false) => {
      let claims: any;
      try { claims = await request.jwtVerify(); }
      catch { reply.code(401).send({ error: "Authentication required" }); return null; }
      if (claims?.client !== "dashboard" || typeof claims?.sub !== "string") {
        reply.code(403).send({ error: "Dashboard access required" }); return null;
      }
      const context = await resolveTenantContext(db, claims, {}, secret);
      if (!context?.tenantId || !context?.userId) {
        reply.code(403).send({ error: "Active Tenant membership required" }); return null;
      }
      const permission = write ? "bee-organizations.write" : "bee-organizations.read";
      if (!hasTenantPermissionForScope(context, permission, { type: "tenant" })) {
        reply.code(403).send({ error: "Insufficient permission" }); return null;
      }
      return { tenantId: context.tenantId, userId: context.userId, context };
    };

    const canReadOrganization = async (context: TenantContext, tenantId: string, organizationId: string) => {
      if (hasTenantPermissionForScope(context, "bee-organizations.read", { type: "organization", id: organizationId })) return true;
      const scopedUnits = await units.find({ tenantId, organizationId, status: "active" }).toArray();
      return scopedUnits.some(unit => hasTenantPermissionForScope(context, "bee-organizations.read", { type: "unit", id: unit.id, organizationId }));
    };

    ctx.server.get("/business-organizations/health", async () => ({ status: "ok", module: "bee-organizations", version: "0.1.0" }));

    ctx.server.get("/business-organizations", async (request: any, reply: any) => {
      const auth = await authorize(request, reply);
      if (!auth) return;
      const rows = await organizations.find({ tenantId: auth.tenantId, status: "active" }).sort({ name: 1 }).limit(200).toArray();
      const visible = [];
      for (const row of rows) if (await canReadOrganization(auth.context, auth.tenantId, row.id)) visible.push(row);
      return { organizations: visible.map(row => ({ id: row.id, businessPartyId: row.businessPartyId, name: row.name, status: row.status, createdAt: row.createdAt, updatedAt: row.updatedAt })) };
    });

    ctx.server.post("/business-organizations", async (request: any, reply: any) => {
      const auth = await authorize(request, reply, true);
      if (!auth) return;
      if (!hasTenantPermissionForScope(auth.context, "bee-organizations.write", { type: "tenant" })) return reply.code(403).send({ error: "Access policy denies creating organizations in this Tenant" });
      const businessPartyId = clean(request.body?.businessPartyId, 80);
      if (!businessPartyId) return reply.code(400).send({ error: "businessPartyId is required" });
      const party = await parties.findOne({ tenantId: auth.tenantId, id: businessPartyId, type: "business", status: "active" });
      if (!party) return reply.code(404).send({ error: "Active business identity not found in the current Tenant" });
      const now = new Date();
      const item: BusinessOrganization = { id: randomUUID(), tenantId: auth.tenantId, businessPartyId, name: party.displayName, status: "active", createdAt: now, updatedAt: now, createdBy: auth.userId };
      try { await organizations.insertOne(item); }
      catch (error: any) { if (error?.code === 11000) return reply.code(409).send({ error: "Business identity already has an organization structure" }); throw error; }
      return reply.code(201).send({ organization: { id: item.id, businessPartyId, name: item.name, status: item.status, createdAt: item.createdAt } });
    });

    ctx.server.get("/business-organizations/:organizationId/units", async (request: any, reply: any) => {
      const auth = await authorize(request, reply);
      if (!auth) return;
      const organizationId = clean(request.params?.organizationId, 80);
      if (!organizationId) return reply.code(400).send({ error: "Invalid organizationId" });
      const organization = await organizations.findOne({ tenantId: auth.tenantId, id: organizationId, status: "active" });
      if (!organization) return reply.code(404).send({ error: "Organization not found" });
      if (!await canReadOrganization(auth.context, auth.tenantId, organizationId)) return reply.code(404).send({ error: "Organization not found" });
      const rows = await units.find({ tenantId: auth.tenantId, organizationId, status: "active" }).sort({ name: 1 }).limit(500).toArray();
      const visible = rows.filter(row => hasTenantPermissionForScope(auth.context, "bee-organizations.read", { type: "unit", id: row.id, organizationId }));
      return { units: await Promise.all(visible.map(async row => {
        const parentVisible = row.parentUnitId ? hasTenantPermissionForScope(auth.context, "bee-organizations.read", { type: "unit", id: row.parentUnitId, organizationId }) : false;
        return { id: row.id, parentUnitId: parentVisible ? row.parentUnitId : undefined, name: row.name, code: row.code, kind: row.kind, status: row.status };
      })) };
    });

    ctx.server.post("/business-organizations/:organizationId/units", async (request: any, reply: any) => {
      const auth = await authorize(request, reply, true);
      if (!auth) return;
      const organizationId = clean(request.params?.organizationId, 80);
      const name = clean(request.body?.name, 120);
      const kind = request.body?.kind;
      const parentUnitId = clean(request.body?.parentUnitId, 80);
      const code = clean(request.body?.code, 40);
      if (!organizationId || !name || !isValidOrganizationUnitKind(kind)) return reply.code(400).send({ error: "organizationId, name and a valid unit kind are required" });
      const organization = await organizations.findOne({ tenantId: auth.tenantId, id: organizationId, status: "active" });
      if (!organization) return reply.code(404).send({ error: "Organization not found" });
      if (!hasTenantPermissionForScope(auth.context, "bee-organizations.write", { type: "organization", id: organizationId })) return reply.code(403).send({ error: "Access policy denies managing units in this organization" });
      if (parentUnitId && !await units.findOne({ tenantId: auth.tenantId, organizationId, id: parentUnitId, status: "active" })) {
        return reply.code(400).send({ error: "Parent unit must belong to this organization and be active" });
      }
      const now = new Date();
      const item: OrganizationUnit = { id: randomUUID(), tenantId: auth.tenantId, organizationId, ...(parentUnitId ? { parentUnitId } : {}), name, ...(code ? { code } : {}), kind, status: "active", createdAt: now, updatedAt: now, createdBy: auth.userId };
      try { await units.insertOne(item); }
      catch (error: any) { if (error?.code === 11000) return reply.code(409).send({ error: "An active unit with this name already exists under the selected parent" }); throw error; }
      return reply.code(201).send({ unit: { id: item.id, parentUnitId: item.parentUnitId, name, code, kind, status: item.status } });
    });

    ctx.server.post("/business-organizations/:organizationId/memberships", async (request: any, reply: any) => {
      const auth = await authorize(request, reply, true);
      if (!auth) return;
      const organizationId = clean(request.params?.organizationId, 80);
      const personPartyId = clean(request.body?.personPartyId, 80);
      const relationshipId = clean(request.body?.relationshipId, 80);
      const unitId = clean(request.body?.unitId, 80);
      const role = request.body?.role;
      const title = clean(request.body?.title, 120);
      const validFrom = request.body?.validFrom === undefined ? new Date() : parseOrganizationDate(request.body.validFrom);
      if (!organizationId || !personPartyId || !relationshipId || !isValidOrganizationRole(role) || !validFrom) {
        return reply.code(400).send({ error: "organizationId, personPartyId, relationshipId, valid role and validFrom are required" });
      }
      const organization = await organizations.findOne({ tenantId: auth.tenantId, id: organizationId, status: "active" });
      if (!organization) return reply.code(404).send({ error: "Organization not found" });
      const person = await parties.findOne({ tenantId: auth.tenantId, id: personPartyId, type: "person", status: "active" });
      if (!person) return reply.code(404).send({ error: "Active person identity not found in the current Tenant" });
      if (unitId && !await units.findOne({ tenantId: auth.tenantId, organizationId, id: unitId, status: "active" })) return reply.code(400).send({ error: "Unit must belong to this organization and be active" });
      const organizationScopeAllowed = hasTenantPermissionForScope(auth.context, "bee-organizations.write", { type: "organization", id: organizationId });
      const unitScopeAllowed = unitId ? hasTenantPermissionForScope(auth.context, "bee-organizations.write", { type: "unit", id: unitId, organizationId }) : false;
      if (!organizationScopeAllowed && !unitScopeAllowed) return reply.code(403).send({ error: "Access policy denies assigning members in this scope" });
      const relationship = await relationships.findOne({ tenantId: auth.tenantId, id: relationshipId, fromPartyId: personPartyId, toPartyId: organization.businessPartyId, type: { $in: ["employment", "representative", "owner"] }, status: "active", validFrom: { $lte: validFrom } });
      if (!relationship) return reply.code(409).send({ error: "An active employment, representative or owner relationship to this business is required" });
      const now = new Date();
      const item: OrganizationMembership = { id: randomUUID(), tenantId: auth.tenantId, organizationId, personPartyId, relationshipId, ...(unitId ? { unitId } : {}), role, ...(title ? { title } : {}), status: "active", validFrom, createdAt: now, updatedAt: now, createdBy: auth.userId };
      try { await memberships.insertOne(item); }
      catch (error: any) { if (error?.code === 11000) return reply.code(409).send({ error: "This active relationship is already assigned to the organization" }); throw error; }
      return reply.code(201).send({ membership: { id: item.id, organizationId, personPartyId, unitId, relationshipId, role, title, status: item.status, validFrom } });
    });

    ctx.server.get("/business-organizations/:organizationId/memberships", async (request: any, reply: any) => {
      const auth = await authorize(request, reply);
      if (!auth) return;
      const organizationId = clean(request.params?.organizationId, 80);
      if (!organizationId) return reply.code(400).send({ error: "Invalid organizationId" });
      if (!await organizations.findOne({ tenantId: auth.tenantId, id: organizationId, status: "active" }) || !await canReadOrganization(auth.context, auth.tenantId, organizationId)) return reply.code(404).send({ error: "Organization not found" });
      const rows = await memberships.find({ tenantId: auth.tenantId, organizationId, status: "active" }).sort({ createdAt: -1 }).limit(500).toArray();
      const visible = rows.filter(row => row.unitId
        ? hasTenantPermissionForScope(auth.context, "bee-organizations.read", { type: "unit", id: row.unitId, organizationId })
        : hasTenantPermissionForScope(auth.context, "bee-organizations.read", { type: "organization", id: organizationId }));
      return { memberships: visible.map(row => ({ id: row.id, personPartyId: row.personPartyId, unitId: row.unitId, relationshipId: row.relationshipId, role: row.role, title: row.title, validFrom: row.validFrom })) };
    });

    ctx.server.post("/business-organizations/:organizationId/memberships/:membershipId/end", async (request: any, reply: any) => {
      const auth = await authorize(request, reply, true);
      if (!auth) return;
      const organizationId = clean(request.params?.organizationId, 80);
      const membershipId = clean(request.params?.membershipId, 80);
      if (!organizationId || !membershipId) return reply.code(400).send({ error: "Invalid organizationId or membershipId" });
      const existing = await memberships.findOne({ tenantId: auth.tenantId, organizationId, id: membershipId, status: "active" });
      if (!existing) return reply.code(404).send({ error: "Active organization membership not found" });
      const scopeAllowed = existing.unitId
        ? hasTenantPermissionForScope(auth.context, "bee-organizations.write", { type: "unit", id: existing.unitId, organizationId })
        : hasTenantPermissionForScope(auth.context, "bee-organizations.write", { type: "organization", id: organizationId });
      if (!scopeAllowed) return reply.code(403).send({ error: "Access policy denies ending this membership" });
      const endedAt = new Date();
      const updated = await memberships.findOneAndUpdate(
        { tenantId: auth.tenantId, organizationId, id: membershipId, status: "active" },
        { $set: { status: "ended", endedAt, endedBy: auth.userId, updatedAt: endedAt } },
        { returnDocument: "after", includeResultMetadata: false }
      );
      if (!updated) return reply.code(404).send({ error: "Active organization membership not found" });
      return { membership: { id: updated.id, status: updated.status, endedAt: updated.endedAt } };
    });

    ctx.logger.info("Bee Organizations initialized: real-business structures ready.");
  }
};
