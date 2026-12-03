import type { BeePlugin } from "../../core/types.js";
import type { Collection, Db } from "mongodb";
import { randomUUID } from "node:crypto";
import { resolveTenantContext } from "../../core/tenant-context.js";
import { hasTenantPermissionForScope } from "../../core/access-policy.js";

type User = { id: string; email: string; enabled: boolean; createdAt?: Date };
type Membership = { userId: string; tenantId: string; status: string };
type Party = {
  id: string; tenantId: string; type: "person"; status: "active" | "archived";
  displayName: string; person: { preferredName?: string; legalFirstName?: string; legalLastName?: string };
  contact?: { email?: string }; createdAt: Date; updatedAt: Date; createdBy: string;
};
type AccountIdentityLink = { id: string; tenantId: string; userId: string; partyId: string; createdAt: Date; updatedAt: Date };

const clean = (value: unknown, max = 120): string | undefined => {
  if (typeof value !== "string") return undefined;
  const result = value.trim().replace(/[\u0000-\u001f\u007f]/g, "");
  return result ? result.slice(0, max) : undefined;
};
const displayName = (user: User): string => user.email.split("@")[0].slice(0, 120) || "Account user";

export const beeAccountsPlugin: BeePlugin = {
  manifest: {
    name: "bee-accounts", version: "0.1.0",
    description: "Account-to-person identity linkage and self-service account profile integration; authentication remains owned by Core Auth.",
    dependencies: ["auth", "organizations", "bee-identity"], requiredServices: ["mongoDbName", "sessionIdSecret"],
    scope: "tenant", activationPolicy: "automatic", apiPrefixes: ["/accounts"]
  },
  async initialize(ctx) {
    const db: Db = ctx.mongoClient.db(String(ctx.config.mongoDbName ?? "bee_core"));
    const secret = String(ctx.config.sessionIdSecret ?? "");
    if (secret.length < 32) throw new Error("Bee Accounts requires the session resource ID secret.");
    const users: Collection<User> = db.collection("users");
    const memberships: Collection<Membership> = db.collection("memberships");
    const parties: Collection<Party> = db.collection("identity_parties");
    const links: Collection<AccountIdentityLink> = db.collection("account_identity_links");
    await Promise.all([
      links.createIndex({ id: 1 }, { unique: true, name: "account_identity_link_id_unique" }),
      links.createIndex({ tenantId: 1, userId: 1 }, { unique: true, name: "account_identity_link_tenant_user_unique" }),
      links.createIndex({ tenantId: 1, partyId: 1 }, { unique: true, name: "account_identity_link_tenant_party_unique" })
    ]);

    const resolveAccount = async (request: any, reply: any, write = false) => {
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
      const requiredPermission = write ? "bee-accounts.write" : "bee-accounts.read";
      if (!hasTenantPermissionForScope(context, requiredPermission, { type: "tenant" })) { reply.code(403).send({ error: "Insufficient permission" }); return null; }
      const membership = await memberships.findOne({ tenantId: context.tenantId, userId: context.userId, status: "active" });
      if (!membership) { reply.code(403).send({ error: "Active Tenant membership required" }); return null; }
      const user = await users.findOne({ id: context.userId, enabled: true });
      if (!user) { reply.code(404).send({ error: "Active account not found" }); return null; }
      return { tenantId: context.tenantId, userId: context.userId, user };
    };

    const ensureIdentity = async (tenantId: string, user: User): Promise<Party> => {
      const existing = await links.findOne({ tenantId, userId: user.id });
      if (existing) {
        const party = await parties.findOne({ tenantId, id: existing.partyId, type: "person", status: "active" });
        if (party) return party;
        throw new Error("Bee Accounts identity link points to a missing or inactive person identity.");
      }
      const now = new Date();
      const name = displayName(user);
      const party: Party = {
        id: randomUUID(), tenantId, type: "person", status: "active", displayName: name,
        person: { preferredName: name }, contact: { email: user.email },
        createdAt: now, updatedAt: now, createdBy: user.id
      };
      try {
        await parties.insertOne(party);
        await links.insertOne({ id: randomUUID(), tenantId, userId: user.id, partyId: party.id, createdAt: now, updatedAt: now });
        return party;
      } catch (error: any) {
        if (error?.code !== 11000) {
          await parties.deleteOne({ tenantId, id: party.id });
          throw error;
        }
        await parties.deleteOne({ tenantId, id: party.id });
        const raced = await links.findOne({ tenantId, userId: user.id });
        if (!raced) throw error;
        const linkedParty = await parties.findOne({ tenantId, id: raced.partyId, type: "person", status: "active" });
        if (!linkedParty) throw new Error("Bee Accounts concurrent identity link could not be resolved.");
        return linkedParty;
      }
    };

    let linkedExistingAccounts = 0;
    for await (const membership of memberships.find({ status: "active" }).project<{ tenantId: string; userId: string }>({ tenantId: 1, userId: 1, _id: 0 })) {
      const existingUser = await users.findOne({ id: membership.userId, enabled: true });
      if (!existingUser) continue;
      await ensureIdentity(membership.tenantId, existingUser);
      linkedExistingAccounts += 1;
    }
    if (linkedExistingAccounts) ctx.logger.info("Bee Accounts existing identity links ensured", { count: linkedExistingAccounts });

    ctx.server.get("/accounts/health", async () => ({ status: "ok", module: "bee-accounts", version: "0.1.0" }));
    ctx.server.get("/accounts/me", async (request: any, reply: any) => {
      const auth = await resolveAccount(request, reply);
      if (!auth) return;
      const party = await ensureIdentity(auth.tenantId, auth.user);
      return {
        account: { id: auth.user.id, email: auth.user.email, enabled: auth.user.enabled, createdAt: auth.user.createdAt },
        identity: { id: party.id, type: party.type, displayName: party.displayName, person: party.person }
      };
    });
    ctx.server.patch("/accounts/me/profile", async (request: any, reply: any) => {
      const auth = await resolveAccount(request, reply, true);
      if (!auth) return;
      const firstName = clean(request.body?.legalFirstName);
      const lastName = clean(request.body?.legalLastName);
      const preferredName = clean(request.body?.preferredName);
      if (!firstName && !lastName && !preferredName) return reply.code(400).send({ error: "At least one valid profile name is required" });
      const party = await ensureIdentity(auth.tenantId, auth.user);
      const person = {
        ...(firstName ? { legalFirstName: firstName } : party.person.legalFirstName ? { legalFirstName: party.person.legalFirstName } : {}),
        ...(lastName ? { legalLastName: lastName } : party.person.legalLastName ? { legalLastName: party.person.legalLastName } : {}),
        ...(preferredName ? { preferredName } : party.person.preferredName ? { preferredName: party.person.preferredName } : {})
      };
      const nextName = preferredName ?? [person.legalFirstName, person.legalLastName].filter(Boolean).join(" ") ?? party.displayName;
      await parties.updateOne({ tenantId: auth.tenantId, id: party.id, type: "person" }, { $set: { person, displayName: nextName || party.displayName, updatedAt: new Date() } });
      return { identity: { id: party.id, type: "person", displayName: nextName || party.displayName, person } };
    });
    ctx.logger.info("Bee Accounts initialized: tenant-scoped account identity linkage ready.");
  }
};
