import type { Collection, Db, Document } from "mongodb";
import { ensureTenantAuditIndexes, ensureTenantAuditOutboxIndexes, type TenantAuditEvent, type TenantAuditOutboxRecord } from "../../core/audit-log.js";

export type ConnectedDeviceStatus = "pending" | "active" | "suspended" | "revoked" | "expired" | "unlinked";
export type ConnectedDeviceRecord = Document & {
  id:string; tenantId:string; ownerUserId:string; requestedBy:string; pairingChallengeId?:string; name:string;
  deviceType:string; platform:string; appVersion:string|null;
  requestedCapabilities:string[]; grantedCapabilities:string[]; credentialHash:string; credentialId?:string; accessTokenId?:string; accessTokenHash?:string; accessTokenExpiresAt?:Date; refreshTokenId?:string; refreshTokenHash?:string; refreshTokenExpiresAt?:Date; usedRefreshTokens?:Array<{id:string;hash:string}>; exchangeCredentialId?:string; exchangeCredentialHash?:string; exchangeRequestId?:string; exchangeResponseEncrypted?:string; exchangeResponseExpiresAt?:Date; lastRefreshTokenId?:string; lastRefreshTokenHash?:string; lastRefreshRequestId?:string; lastRefreshResponseEncrypted?:string; lastRefreshResponseExpiresAt?:Date;
  status:ConnectedDeviceStatus; pairingExpiresAt:Date; createdAt:Date; updatedAt:Date; pendingAuditEventIds?:string[];
  approvedAt:Date|null; approvedBy:string|null; revokedAt:Date|null; revokedBy:string|null; lastSeenAt:Date|null;
};
export type PairingChallengeRecord = Document & {
  id:string; tenantId:string; userId:string; createdBy:string; tokenHash:string; requestedCapabilities:string[];
  status:"issued"|"claimed"|"cancelled"; expiresAt:Date; createdAt:Date; claimedAt:Date|null; deviceId:string|null;
};
export class ConnectedDevicesRepository {
  readonly db: Db;
  readonly devices:Collection<ConnectedDeviceRecord>;
  readonly challenges:Collection<PairingChallengeRecord>;
  constructor(db:Db){
    this.db=db;
    this.devices=db.collection<ConnectedDeviceRecord>("connected_devices");
    this.challenges=db.collection<PairingChallengeRecord>("connected_device_pairing_challenges");
  }
  async initializeIndexes():Promise<void>{
    await ensureTenantAuditIndexes(this.db.collection<TenantAuditEvent>("tenant_audit_events"));
    await ensureTenantAuditOutboxIndexes(this.db.collection<TenantAuditOutboxRecord>("tenant_audit_outbox"));
    await Promise.all([
      this.devices.createIndex({tenantId:1,id:1},{unique:true,name:"connected_devices_tenant_id_unique"}),
      this.devices.createIndex({tenantId:1,ownerUserId:1,status:1,createdAt:-1},{name:"connected_devices_owner_status"}),
      this.devices.createIndex({credentialHash:1},{unique:true,name:"connected_devices_credential_hash_unique"}),
      this.devices.createIndex({credentialId:1},{unique:true,name:"connected_devices_credential_id_unique",partialFilterExpression:{credentialId:{$type:"string"}}}),
      this.devices.createIndex({accessTokenId:1},{unique:true,name:"connected_devices_access_token_id_unique",partialFilterExpression:{accessTokenId:{$type:"string"}}}),
      this.devices.createIndex({refreshTokenId:1},{unique:true,name:"connected_devices_refresh_token_id_unique",partialFilterExpression:{refreshTokenId:{$type:"string"}}}),
      this.devices.createIndex({"usedRefreshTokens.id":1,"usedRefreshTokens.hash":1},{name:"connected_devices_refresh_replay_lookup"}),
      this.devices.createIndex({exchangeRequestId:1,exchangeCredentialHash:1},{name:"connected_devices_exchange_recovery_lookup",partialFilterExpression:{exchangeRequestId:{$type:"string"}}}),
      this.devices.createIndex({lastRefreshTokenId:1,lastRefreshTokenHash:1,lastRefreshRequestId:1},{name:"connected_devices_refresh_recovery_lookup",partialFilterExpression:{lastRefreshRequestId:{$type:"string"}}}),
      this.challenges.createIndex({id:1},{unique:true,name:"connected_device_pairing_id_unique"}),
      this.challenges.createIndex({tokenHash:1},{unique:true,name:"connected_device_pairing_token_unique"}),
      this.challenges.createIndex({expiresAt:1},{expireAfterSeconds:0,name:"connected_device_pairing_expiry"}),
      this.challenges.createIndex({tenantId:1,userId:1,createdAt:-1},{name:"connected_device_pairing_owner"})
    ]);
  }
}
