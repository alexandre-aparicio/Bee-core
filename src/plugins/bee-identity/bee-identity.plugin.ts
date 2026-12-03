import type { BeePlugin } from "../../core/types.js";
import type { Db, Collection } from "mongodb";
import { createHmac, randomUUID } from "node:crypto";
import { resolveTenantContext } from "../../core/tenant-context.js";
import { hasTenantPermissionForScope } from "../../core/access-policy.js";

type PartyType = "person" | "business";
type PartyStatus = "active" | "archived";
type Party = {
  id: string;
  tenantId: string;
  type: PartyType;
  status: PartyStatus;
  displayName: string;
  person?: { legalFirstName?: string; legalLastName?: string; preferredName?: string };
  business?: { legalName?: string; tradingName?: string; taxCountry?: string; taxIdHash?: string };
  contact?: { email?: string; phone?: string; website?: string };
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
};

const clean = (value: unknown, max = 160): string | undefined => {
  if (typeof value !== "string") return undefined;
  const result = value.trim().replace(/[\u0000-\u001f\u007f]/g, "");
  return result ? result.slice(0, max) : undefined;
};
const safeParty = (party: Party) => ({
  id: party.id, type: party.type, status: party.status, displayName: party.displayName,
  ...(party.person ? { person: party.person } : {}),
  ...(party.business ? { business: { legalName: party.business.legalName, tradingName: party.business.tradingName, taxCountry: party.business.taxCountry } } : {}),
  ...(party.contact ? { contact: { email: party.contact.email, phone: party.contact.phone, website: party.contact.website } } : {}),
  createdAt: party.createdAt, updatedAt: party.updatedAt
});

export const beeIdentityPlugin: BeePlugin = {
  manifest: {
    name: "bee-identity", version: "0.1.0",
    description: "Person and business identities, separate from accounts and Tenant workspaces.",
    dependencies: ["auth", "organizations"], requiredServices: ["mongoDbName", "sessionIdSecret"],
    scope: "tenant", activationPolicy: "automatic",
    apiPrefixes: ["/identity"]
  },
  async initialize(ctx) {
    const db: Db = ctx.mongoClient.db(String(ctx.config.mongoDbName ?? "bee_core"));
    const secret = String(ctx.config.sessionIdSecret ?? "");
    if (secret.length < 32) throw new Error("Bee Identity requires the session resource ID secret.");
    const parties: Collection<Party> = db.collection("identity_parties");
    await Promise.all([
      parties.createIndex({ id: 1 }, { unique: true, name: "identity_party_id_unique" }),
      parties.createIndex({ tenantId: 1, id: 1 }, { unique: true, name: "identity_party_tenant_id_unique" }),
      parties.createIndex({ tenantId: 1, type: 1, status: 1, displayName: 1 }, { name: "identity_party_tenant_type_status_name" }),
      parties.createIndex({ tenantId: 1, "business.taxCountry": 1, "business.taxIdHash": 1 }, { unique: true, partialFilterExpression: { "business.taxCountry": { $type: "string" }, "business.taxIdHash": { $type: "string" } }, name: "identity_business_tax_identity_unique" })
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
      const requiredPermission = write ? "bee-identity.write" : "bee-identity.read";
      if (!hasTenantPermissionForScope(context, requiredPermission, { type: "tenant" })) {
        reply.code(403).send({ error: "Insufficient permission" }); return null;
      }
      return { tenantId: String(context.tenantId), userId: String(context.userId) };
    };

    ctx.server.get("/identity/parties", async (request: any, reply: any) => {
      const auth = await authorize(request, reply);
      if (!auth) return;
      const type = request.query?.type;
      if (type !== undefined && type !== "person" && type !== "business") return reply.code(400).send({ error: "Invalid party type" });
      const filter: Record<string, unknown> = { tenantId: auth.tenantId, status: "active" };
      if (type) filter.type = type;
      const rows = await parties.find(filter).sort({ displayName: 1 }).limit(200).toArray();
      return { parties: rows.map(safeParty) };
    });

    ctx.server.post("/identity/parties", async (request: any, reply: any) => {
      const auth = await authorize(request, reply, true);
      if (!auth) return;
      const body = request.body ?? {};
      if (body.type !== "person" && body.type !== "business") return reply.code(400).send({ error: "type must be person or business" });
      const person = body.type === "person" ? {
        legalFirstName: clean(body.person?.legalFirstName),
        legalLastName: clean(body.person?.legalLastName),
        preferredName: clean(body.person?.preferredName)
      } : undefined;
      const businessTaxId = clean(body.business?.taxId, 80);
      const businessTaxCountry = clean(body.business?.taxCountry, 2)?.toUpperCase();
      if (body.type === "business" && businessTaxId && !businessTaxCountry) {
        return reply.code(400).send({ error: "taxCountry is required when taxId is supplied" });
      }
      const business = body.type === "business" ? {
        legalName: clean(body.business?.legalName),
        tradingName: clean(body.business?.tradingName),
        taxCountry: businessTaxCountry,
        ...(businessTaxId ? { taxIdHash: createHmac("sha256", secret).update(businessTaxCountry + ":" + businessTaxId.replace(/[\\s.-]/g, "").toUpperCase()).digest("hex") } : {})
      } : undefined;
      const displayName = clean(body.displayName) ??
        (body.type === "person" ? [person?.legalFirstName, person?.legalLastName].filter(Boolean).join(" ") : business?.tradingName ?? business?.legalName);
      if (!displayName) return reply.code(400).send({ error: "A displayName or legal name is required" });
      const email = clean(body.contact?.email, 254)?.toLowerCase();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply.code(400).send({ error: "Invalid contact email" });
      const now = new Date();
      const party: Party = {
        id: randomUUID(), tenantId: auth.tenantId, type: body.type, status: "active",
        displayName, ...(person ? { person } : {}), ...(business ? { business } : {}),
        ...(email || clean(body.contact?.phone, 40) || clean(body.contact?.website, 240) ? { contact: {
          ...(email ? { email } : {}), ...(clean(body.contact?.phone, 40) ? { phone: clean(body.contact.phone, 40) } : {}),
          ...(clean(body.contact?.website, 240) ? { website: clean(body.contact.website, 240) } : {})
        } } : {}),
        createdAt: now, updatedAt: now, createdBy: auth.userId
      };
      try { await parties.insertOne(party); }
      catch (error: any) {
        if (error?.code === 11000) return reply.code(409).send({ error: "A business with this tax identity already exists in this Tenant" });
        throw error;
      }
      return reply.code(201).send({ party: safeParty(party) });
    });

    ctx.server.get("/identity/health", async () => ({ status: "ok", module: "bee-identity", version: "0.1.0" }));
    ctx.logger.info("Bee Identity initialized: tenant-scoped person and business directory ready.");
  }
};
