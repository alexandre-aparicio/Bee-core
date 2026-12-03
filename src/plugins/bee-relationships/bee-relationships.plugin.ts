import type { BeePlugin } from "../../core/types.js";
import type { Collection, Db } from "mongodb";
import { randomUUID } from "node:crypto";
import { resolveTenantContext } from "../../core/tenant-context.js";
import { hasTenantPermissionForScope } from "../../core/access-policy.js";

export type RelationshipType =
  | "employment"
  | "representative"
  | "commercial_contact"
  | "contact_person"
  | "owner"
  | "customer"
  | "supplier"
  | "partner";

type PartyType = "person" | "business";
type Party = { id: string; tenantId: string; type: PartyType; status: string; displayName: string };
type RelationshipStatus = "active" | "ended";
type Relationship = {
  id: string;
  tenantId: string;
  fromPartyId: string;
  toPartyId: string;
  type: RelationshipType;
  status: RelationshipStatus;
  title?: string;
  department?: string;
  validFrom: Date;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  endedAt?: Date;
  endedBy?: string;
};

const PERSON_TO_BUSINESS = new Set<RelationshipType>([
  "employment", "representative", "commercial_contact", "contact_person", "owner"
]);
const BUSINESS_TO_BUSINESS = new Set<RelationshipType>(["customer", "supplier", "partner"]);
const RELATIONSHIP_TYPES = new Set<RelationshipType>([...PERSON_TO_BUSINESS, ...BUSINESS_TO_BUSINESS]);

const clean = (value: unknown, max = 160): string | undefined => {
  if (typeof value !== "string") return undefined;
  const result = value.trim();
  return result ? result.slice(0, max) : undefined;
};

export function isValidRelationshipPair(type: unknown, fromType: unknown, toType: unknown): type is RelationshipType {
  if (typeof type !== "string" || !RELATIONSHIP_TYPES.has(type as RelationshipType)) return false;
  if (PERSON_TO_BUSINESS.has(type as RelationshipType)) return fromType === "person" && toType === "business";
  if (BUSINESS_TO_BUSINESS.has(type as RelationshipType)) return fromType === "business" && toType === "business";
  return false;
}

export function parseRelationshipDate(value: unknown): Date | null {
  if (typeof value !== "string" || value.length > 40) return null;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const isoDateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value);
  if (!dateOnly && !isoDateTime) return null;
  const date = new Date(dateOnly ? value + "T00:00:00.000Z" : value);
  if (!Number.isFinite(date.getTime())) return null;
  if (dateOnly && date.toISOString().slice(0, 10) !== value) return null;
  return date;
}

const safeRelationship = (item: Relationship, names?: Map<string, string>) => ({
  id: item.id,
  fromParty: { id: item.fromPartyId, ...(names?.has(item.fromPartyId) ? { displayName: names.get(item.fromPartyId) } : {}) },
  toParty: { id: item.toPartyId, ...(names?.has(item.toPartyId) ? { displayName: names.get(item.toPartyId) } : {}) },
  type: item.type,
  status: item.status,
  ...(item.title ? { title: item.title } : {}),
  ...(item.department ? { department: item.department } : {}),
  validFrom: item.validFrom,
  ...(item.endedAt ? { endedAt: item.endedAt } : {}),
  createdAt: item.createdAt,
  updatedAt: item.updatedAt
});

export const beeRelationshipsPlugin: BeePlugin = {
  manifest: {
    name: "bee-relationships",
    version: "0.1.0",
    description: "Tenant-scoped, time-aware relationships between people and real-world businesses.",
    dependencies: ["auth", "organizations", "bee-identity"],
    requiredServices: ["mongoDbName", "sessionIdSecret"],
    scope: "tenant",
    activationPolicy: "automatic",
    apiPrefixes: ["/relationships"]
  },
  async initialize(ctx) {
    const db: Db = ctx.mongoClient.db(String(ctx.config.mongoDbName ?? "bee_core"));
    const secret = String(ctx.config.sessionIdSecret ?? "");
    if (secret.length < 32) throw new Error("Bee Relationships requires the session resource ID secret.");
    const relationships: Collection<Relationship> = db.collection("identity_relationships");
    const parties: Collection<Party> = db.collection("identity_parties");

    await Promise.all([
      relationships.createIndex({ id: 1 }, { unique: true, name: "identity_relationship_id_unique" }),
      relationships.createIndex({ tenantId: 1, id: 1 }, { unique: true, name: "identity_relationship_tenant_id_unique" }),
      relationships.createIndex(
        { tenantId: 1, fromPartyId: 1, toPartyId: 1, type: 1 },
        { unique: true, partialFilterExpression: { status: "active" }, name: "identity_relationship_active_pair_unique" }
      ),
      relationships.createIndex({ tenantId: 1, fromPartyId: 1, status: 1, updatedAt: -1 }, { name: "identity_relationship_from_status_updated" }),
      relationships.createIndex({ tenantId: 1, toPartyId: 1, status: 1, updatedAt: -1 }, { name: "identity_relationship_to_status_updated" })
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
      const permission = write ? "bee-relationships.write" : "bee-relationships.read";
      if (!hasTenantPermissionForScope(context, permission, { type: "tenant" })) {
        reply.code(403).send({ error: "Insufficient permission" }); return null;
      }
      return { tenantId: context.tenantId, userId: context.userId };
    };

    ctx.server.get("/relationships/health", async () => ({ status: "ok", module: "bee-relationships", version: "0.1.0" }));

    ctx.server.get("/relationships", async (request: any, reply: any) => {
      const auth = await authorize(request, reply);
      if (!auth) return;
      const query = request.query ?? {};
      const filter: Record<string, unknown> = { tenantId: auth.tenantId };
      if (query.status !== undefined) {
        if (query.status !== "active" && query.status !== "ended" && query.status !== "all") {
          return reply.code(400).send({ error: "Invalid relationship status" });
        }
        if (query.status !== "all") filter.status = query.status;
      } else {
        filter.status = "active";
      }
      if (query.type !== undefined) {
        if (typeof query.type !== "string" || !RELATIONSHIP_TYPES.has(query.type as RelationshipType)) {
          return reply.code(400).send({ error: "Invalid relationship type" });
        }
        filter.type = query.type;
      }
      if (query.partyId !== undefined) {
        const partyId = clean(query.partyId, 80);
        if (!partyId) return reply.code(400).send({ error: "Invalid partyId" });
        filter.$or = [{ fromPartyId: partyId }, { toPartyId: partyId }];
      }
      const rows = await relationships.find(filter).sort({ updatedAt: -1 }).limit(200).toArray();
      const partyIds = [...new Set(rows.flatMap(row => [row.fromPartyId, row.toPartyId]))];
      const relatedParties = partyIds.length
        ? await parties.find({ tenantId: auth.tenantId, id: { $in: partyIds } }).project({ id: 1, displayName: 1, _id: 0 }).toArray()
        : [];
      const names = new Map<string, string>(relatedParties.map(party => [party.id, party.displayName] as const));
      return { relationships: rows.map(row => safeRelationship(row, names)) };
    });

    ctx.server.post("/relationships", async (request: any, reply: any) => {
      const auth = await authorize(request, reply, true);
      if (!auth) return;
      const body = request.body ?? {};
      const fromPartyId = clean(body.fromPartyId, 80);
      const toPartyId = clean(body.toPartyId, 80);
      if (!fromPartyId || !toPartyId || fromPartyId === toPartyId) {
        return reply.code(400).send({ error: "Two different fromPartyId and toPartyId values are required" });
      }
      if (typeof body.type !== "string" || !RELATIONSHIP_TYPES.has(body.type as RelationshipType)) {
        return reply.code(400).send({ error: "Invalid relationship type" });
      }
      const [fromParty, toParty] = await Promise.all([
        parties.findOne({ tenantId: auth.tenantId, id: fromPartyId, status: "active" }),
        parties.findOne({ tenantId: auth.tenantId, id: toPartyId, status: "active" })
      ]);
      if (!fromParty || !toParty) return reply.code(404).send({ error: "Both active parties must exist in the current Tenant" });
      if (!isValidRelationshipPair(body.type, fromParty.type, toParty.type)) {
        return reply.code(400).send({ error: "Relationship type is incompatible with the party types" });
      }
      const validFrom = body.validFrom === undefined ? new Date() : parseRelationshipDate(body.validFrom);
      if (!validFrom) return reply.code(400).send({ error: "validFrom must be a valid ISO date or datetime" });
      const title = clean(body.title, 120);
      const department = clean(body.department, 120);
      const now = new Date();
      const item: Relationship = {
        id: randomUUID(),
        tenantId: auth.tenantId,
        fromPartyId,
        toPartyId,
        type: body.type,
        status: "active",
        ...(title ? { title } : {}),
        ...(department ? { department } : {}),
        validFrom,
        createdAt: now,
        updatedAt: now,
        createdBy: auth.userId
      };
      try {
        await relationships.insertOne(item);
      } catch (error: any) {
        if (error?.code === 11000) return reply.code(409).send({ error: "An active relationship of this type already exists for these parties" });
        throw error;
      }
      return reply.code(201).send({ relationship: safeRelationship(item, new Map([[fromParty.id, fromParty.displayName], [toParty.id, toParty.displayName]])) });
    });

    ctx.server.post("/relationships/:relationshipId/end", async (request: any, reply: any) => {
      const auth = await authorize(request, reply, true);
      if (!auth) return;
      const relationshipId = clean(request.params?.relationshipId, 80);
      if (!relationshipId) return reply.code(400).send({ error: "Invalid relationshipId" });
      const endedAt = new Date();
      const updated = await relationships.findOneAndUpdate(
        { tenantId: auth.tenantId, id: relationshipId, status: "active" },
        { $set: { status: "ended", endedAt, endedBy: auth.userId, updatedAt: endedAt } },
        { returnDocument: "after", includeResultMetadata: false }
      );
      if (!updated) return reply.code(404).send({ error: "Active relationship not found" });
      return { relationship: safeRelationship(updated) };
    });
    ctx.logger.info("Bee Relationships initialized: tenant-scoped relationship history ready.");
  }
};
