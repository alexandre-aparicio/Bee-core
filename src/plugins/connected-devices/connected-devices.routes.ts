import { randomUUID, timingSafeEqual } from "node:crypto";
import type { Collection } from "mongodb";
import { cancelTenantAuditOutboxEvent, commitTenantAuditOutboxEvent, dispatchTenantAuditOutbox, prepareTenantAuditOutboxEvent, type TenantAuditOutboxRecord, type AuditAction } from "../../core/audit-log.js";

import { createDeviceCredential, createDeviceSessionTokens, createInvalidatedDeviceCredential, createPairingSecrets, decryptDeviceSessionPayload, encryptDeviceSessionPayload, hashDeviceSecret, isConnectedDeviceOwnerActive, isDeviceAdministrator, normalizeRequestedCapabilities, publicDevice } from "./connected-devices.service.js";
import type { ConnectedDeviceRecord } from "./connected-devices.repository.js";
const clean=(value:unknown,max=80):string=>String(value??"").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,max);

export function registerConnectedDevicesRoutes(ctx:any,deps:any):void{
 const {repository,dashboardTenant,authenticateDevice,access,availablePermissions,findDeviceByCredential,secret}=deps;
 const auditOutbox=repository.db?.collection ? repository.db.collection("tenant_audit_outbox") as Collection<TenantAuditOutboxRecord> : null;
 const prepareDeviceAudit=async(tenant:any,deviceId:string,action:AuditAction,fromStatus:string,toStatus:string,actorId=tenant.userId)=>{
  if(!auditOutbox)return null;
  try{return await prepareTenantAuditOutboxEvent(auditOutbox,{tenantId:tenant.tenantId,actorId,action,outcome:"success",resourceType:"device",resourceId:deviceId,metadata:{fromStatus,toStatus}});}
  catch(error){ctx.logger?.error("Could not persist Connected Devices audit intent",{tenantId:tenant.tenantId,deviceId,action,error});return null;}
 };
 const cancelDeviceAudit=async(eventId:string)=>{if(auditOutbox)await cancelTenantAuditOutboxEvent(auditOutbox,eventId);};
 const finishDeviceAudit=async(event:TenantAuditOutboxRecord)=>{
  if(!auditOutbox)return;
  try{await commitTenantAuditOutboxEvent(auditOutbox,event.id);await dispatchTenantAuditOutbox(repository.db,ctx.logger);}
  catch(error){ctx.logger?.error("Connected Devices audit outbox dispatch deferred",{eventId:event.id,error});}
 };
 ctx.server.get("/connected-devices/tenant-settings",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  const settings=await repository.db.collection("connected_device_tenant_settings").findOne({tenantId:tenant.tenantId});
  return {templateId:settings?.templateId==="bee-compact"?"bee-compact":"bee-horizon",canManage:isDeviceAdministrator(tenant),templates:[{id:"bee-horizon",name:"Bee Horizon"},{id:"bee-compact",name:"Bee Compact"}]};
 });
 ctx.server.put("/connected-devices/tenant-settings",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  if(!isDeviceAdministrator(tenant))return reply.code(403).send({error:"Organization administrator permission required to change the device template."});
  const templateId=String(request.body?.templateId??"");
  if(!["bee-horizon","bee-compact"].includes(templateId))return reply.code(400).send({error:"Choose a supported device template."});
  const now=new Date();
  await repository.db.collection("connected_device_tenant_settings").updateOne({tenantId:tenant.tenantId},{$set:{tenantId:tenant.tenantId,templateId,updatedAt:now,updatedBy:tenant.userId},$setOnInsert:{createdAt:now}},{upsert:true});
  return {success:true,templateId};
 });
 ctx.server.get("/connected-devices/tenant-users",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  if(!isDeviceAdministrator(tenant))return reply.code(403).send({error:"Organization administrator permission required."});
  const users=await access.listActiveTenantUsers(tenant.tenantId);
  return {users,currentUserId:tenant.userId};
 });
 ctx.server.get("/connected-devices/permissions",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  return {permissions:await availablePermissions(tenant.tenantId)};
 });
 ctx.server.post("/connected-devices/pairing-challenges",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  if(!isDeviceAdministrator(tenant))return reply.code(403).send({error:"Organization administrator permission required to create pairing QR codes."});
  const permissions=await availablePermissions(tenant.tenantId);
  let requestedCapabilities:string[];try{requestedCapabilities=normalizeRequestedCapabilities(request.body?.requestedCapabilities??[],permissions);}catch(error){return reply.code(400).send({error:error instanceof Error?error.message:"Invalid permissions"});}
  if(!permissions.length)return reply.code(409).send({error:"No installed connector has declared device permissions for this company."});
  const targetUserId=clean(request.body?.targetUserId??tenant.userId,128);
  if(!await access.isTenantUserActive(tenant.tenantId,targetUserId))return reply.code(400).send({error:"The selected device owner is not an active member of this company."});
  const now=new Date();
  const outstanding=await repository.challenges.countDocuments({tenantId:tenant.tenantId,userId:targetUserId,status:"issued",expiresAt:{$gt:now}});
  if(outstanding>=5)return reply.code(429).send({error:"You already have five active pairing codes. Cancel one or wait for them to expire."});
  const qrToken=createPairingSecrets().qrToken;
  const challenge={id:randomUUID(),tenantId:tenant.tenantId,userId:targetUserId,createdBy:tenant.userId,tokenHash:hashDeviceSecret(qrToken),requestedCapabilities,status:"issued" as const,expiresAt:new Date(now.getTime()+5*60_000),createdAt:now,claimedAt:null,deviceId:null};
  await repository.challenges.insertOne(challenge);
  return reply.code(201).send({challengeId:challenge.id,qrPayload:"bee-device://pair?token="+qrToken,expiresAt:challenge.expiresAt,requestedCapabilities});
 });
 ctx.server.post("/connected-devices/pairing-challenges/:challengeId/cancel",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  const id=clean(request.params.challengeId,64),filter:any={tenantId:tenant.tenantId,id,status:{$in:["issued","claimed"]}};
  if(!isDeviceAdministrator(tenant))filter.userId=tenant.userId;
  const challenge=await repository.challenges.findOne(filter);
  if(!challenge)return reply.code(404).send({error:"Active pairing challenge not found."});
  const cancelled=await repository.challenges.updateOne({tenantId:tenant.tenantId,id,status:challenge.status},{$set:{status:"cancelled"}});
  if(!cancelled.matchedCount)return reply.code(409).send({error:"The pairing request changed. Refresh and try again."});
  if(challenge.status==="claimed"&&challenge.deviceId){
   const invalidated=createInvalidatedDeviceCredential();
   await repository.devices.updateOne({tenantId:tenant.tenantId,id:challenge.deviceId,status:{$in:["pending","active"]}},{$set:{status:"revoked",...invalidated,revokedAt:new Date(),revokedBy:tenant.userId,grantedCapabilities:[],updatedAt:new Date()}});
  }
  return {success:true};
 });
 // Public companion exchange: the one-time QR token is consumed once. The returned
 // credential is separate and remains unusable until tenant-admin approval.
 ctx.server.post("/connected-devices/pair",async(request:any,reply:any)=>{
  let challengeId:string|null=null;
  try{
   const token=clean(request.body?.token,256);
   if(token.length<40)return reply.code(400).send({error:"Invalid pairing token."});
   const challenge=await repository.challenges.findOne({tokenHash:hashDeviceSecret(token),status:"issued",expiresAt:{$gt:new Date()}});
   if(!challenge)return reply.code(410).send({error:"Pairing code is invalid, expired or already used."});
   challengeId=challenge.id;
   const [available,ownerActive,permissions]=await Promise.all([
    access.isPluginAvailable(challenge.tenantId,"connected-devices"),
    access.isTenantUserActive(challenge.tenantId,challenge.userId),
    availablePermissions(challenge.tenantId)
   ]);
   if(!available||!ownerActive)return reply.code(403).send({error:"Connected Devices, company or pairing user is no longer active."});
   const name=clean(request.body?.name,80),deviceType=clean(request.body?.deviceType,40)||"companion",platform=clean(request.body?.platform,40)||"unknown";
   if(!name)return reply.code(400).send({error:"Device name is required."});
   if(challenge.requestedCapabilities.some((permission:string)=>!permissions.some((item:any)=>item.key===permission)))return reply.code(409).send({error:"A requested connector permission is no longer available. Generate a new pairing QR code."});
   const credential=createDeviceCredential(),{deviceCredential}=credential,now=new Date(),deviceId=randomUUID();
   const device:ConnectedDeviceRecord={
    id:deviceId,tenantId:challenge.tenantId,ownerUserId:challenge.userId,requestedBy:challenge.createdBy??challenge.userId,
    pairingChallengeId:challenge.id,name,deviceType,platform,appVersion:clean(request.body?.appVersion,40)||null,
    requestedCapabilities:normalizeRequestedCapabilities(challenge.requestedCapabilities,permissions),grantedCapabilities:[],
    credentialId:credential.credentialId,credentialHash:credential.credentialHash,status:"pending",pairingExpiresAt:new Date(now.getTime()+15*60_000),
    createdAt:now,updatedAt:now,approvedAt:null,approvedBy:null,revokedAt:null,revokedBy:null,lastSeenAt:null
   };
   const claimed=await repository.challenges.updateOne({id:challenge.id,status:"issued",expiresAt:{$gt:now}},{$set:{status:"claimed",claimedAt:now,deviceId}});
   if(!claimed.matchedCount)return reply.code(410).send({error:"Pairing code has already been used."});
   try{
    await repository.devices.insertOne(device);
   }catch(error){
    await repository.challenges.updateOne({id:challenge.id,status:"claimed",deviceId},{$set:{status:"issued",claimedAt:null,deviceId:null}});
    throw error;
   }
   // Keep both names during the migration so older Android builds can complete pairing.
   return reply.code(201).send({
    deviceId,pairingSecret:deviceCredential,deviceCredential,status:"pending",
    approvalExpiresAt:device.pairingExpiresAt,requestedPermissions:device.requestedCapabilities,
    availablePermissions:permissions
   });
  }catch(error){
   const details=error instanceof Error?{name:error.name,message:error.message,stack:error.stack}: {message:String(error)};
   ctx.logger.error("Connected Devices pairing request failed",{challengeId,error:details});
   return reply.code(500).send({error:"Unable to process pairing request. Check Bee Core logs for the pairing error."});
  }
 });
 ctx.server.get("/connected-devices/pairing-status",async(request:any,reply:any)=>{
  const secret=clean(request.headers["x-device-pairing-secret"],256);if(secret.length<40)return reply.code(401).send({error:"Pairing secret required."});
  const device=await findDeviceByCredential(secret,["pending","active"]);
  if(!device||(device.pairingExpiresAt<=new Date()&&device.status==="pending"))return reply.code(404).send({error:"Pairing request expired."});
  const [available,ownerActive]=await Promise.all([access.isPluginAvailable(device.tenantId,"connected-devices"),isConnectedDeviceOwnerActive(access,device)]);
  if(!available||!ownerActive){
   if(!ownerActive){const invalidated=createInvalidatedDeviceCredential();await repository.devices.updateOne({tenantId:device.tenantId,id:device.id,status:{$ne:"revoked"}},{$set:{status:"revoked",...invalidated,revokedAt:new Date(),revokedBy:"system:membership-revoked",grantedCapabilities:[],updatedAt:new Date()}});}
   return reply.code(403).send({error:"Connected Devices or the device owner membership is no longer active."});
  }
  if(device.status==="revoked"||device.status==="suspended"||device.status==="unlinked")return reply.code(403).send({error:"Device access is not active."});
  const [permissions,owners]=await Promise.all([
   availablePermissions(device.tenantId),
   access.getTenantUserSummaries(device.tenantId,[device.ownerUserId])
  ]);
  const availableKeys=new Set<string>(permissions.map((permission:any)=>String(permission.key)));
  const granted=device.grantedCapabilities.filter((key:string)=>availableKeys.has(key));
  const requested=device.requestedCapabilities.filter((key:string)=>availableKeys.has(key));
  const owner=owners.find((item:any)=>item.id===device.ownerUserId);
  return {
   status:device.status,deviceId:device.id,requestedPermissions:requested,
   grantedCapabilities:device.status==="active"?granted:[],
   grantedPermissions:device.status==="active"?granted:[],
   availablePermissions:permissions,
   owner:owner?{name:String(owner.name??""),email:String(owner.email??"")}:{name:"",email:""}
  };
 });
 ctx.server.get("/connected-devices",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  const canManage=isDeviceAdministrator(tenant),now=new Date(),filter:any={tenantId:tenant.tenantId};
  const permissions=await availablePermissions(tenant.tenantId),availableKeys=new Set<string>(permissions.map((permission:any)=>String(permission.key)));
  await repository.devices.updateMany({tenantId:tenant.tenantId,status:"pending",pairingExpiresAt:{$lte:now}},{$set:{status:"expired",updatedAt:now}});
  if(!canManage)filter.ownerUserId=tenant.userId;
  const devices=await repository.devices.find(filter).sort({createdAt:-1}).limit(200).toArray();
  const ownerIds=[...new Set(devices.map((device:ConnectedDeviceRecord)=>device.ownerUserId))];
  const owners=canManage&&ownerIds.length?await access.getTenantUserSummaries(tenant.tenantId,ownerIds):[];
  const ownerById=new Map(owners.map((owner:any)=>[owner.id,{name:owner.name,email:owner.email}]));
  return {devices:devices.map((device:ConnectedDeviceRecord)=>({...publicDevice(device,availableKeys),...(canManage?{owner:ownerById.get(device.ownerUserId)??{name:"Former member",email:""}}:{})})),canManage};
 });
 ctx.server.post("/connected-devices/:deviceId/approve",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  if(!isDeviceAdministrator(tenant))return reply.code(403).send({error:"Organization administrator approval required."});
  const id=clean(request.params.deviceId,64),device=await repository.devices.findOne({tenantId:tenant.tenantId,id,status:"pending",pairingExpiresAt:{$gt:new Date()}});
  if(!device)return reply.code(404).send({error:"Pending device not found or pairing request expired."});
  if(!await isConnectedDeviceOwnerActive(access,device))return reply.code(403).send({error:"The device owner is no longer an active organization member."});
  const permissions=await availablePermissions(tenant.tenantId);
  const availableKeys=new Set<string>(permissions.map((permission:any)=>String(permission.key)));
  if(device.requestedCapabilities.some((capability:string)=>!availableKeys.has(capability)))return reply.code(409).send({error:"A requested connector permission is no longer available. Recreate the pairing request before approving this device."});
  let granted:string[];try{granted=normalizeRequestedCapabilities(request.body?.grantedCapabilities??[],permissions);}catch(error){return reply.code(400).send({error:error instanceof Error?error.message:"Invalid permissions"});}
  if(granted.some(capability=>!device.requestedCapabilities.includes(capability)))return reply.code(400).send({error:"Granted capabilities must be a subset of the device request."});
  const now=new Date(),audit=await prepareDeviceAudit(tenant,id,"device.approved","pending","active");
   if(!audit)return reply.code(503).send({error:"Audit storage is unavailable; the device was not approved. Retry shortly."});
   const result=await repository.devices.updateOne({tenantId:tenant.tenantId,id,status:"pending",pairingExpiresAt:{$gt:now}},{$set:{status:"active",grantedCapabilities:granted,approvedAt:now,approvedBy:tenant.userId,updatedAt:now},$addToSet:{pendingAuditEventIds:audit.id}});
  if(!result.matchedCount){await cancelDeviceAudit(audit.id);return reply.code(409).send({error:"The device request changed. Refresh and try again."});}
  const updated=await repository.devices.findOne({tenantId:tenant.tenantId,id});return {success:true,device:updated?publicDevice(updated,availableKeys):null,availablePermissions:permissions};
 });
 ctx.server.post("/connected-devices/:deviceId/suspend",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  if(!isDeviceAdministrator(tenant))return reply.code(403).send({error:"Organization administrator permission required."});
  const id=clean(request.params.deviceId,64),now=new Date(),invalidatedCredential=createInvalidatedDeviceCredential(),audit=await prepareDeviceAudit(tenant,id,"device.suspended","active","suspended");
  if(!audit)return reply.code(503).send({error:"Audit storage is unavailable; the device was not suspended. Retry shortly."});
  const result=await repository.devices.updateOne({tenantId:tenant.tenantId,id,status:"active"},{$set:{status:"suspended",...invalidatedCredential,grantedCapabilities:[],updatedAt:now},$addToSet:{pendingAuditEventIds:audit.id}});
  if(!result.matchedCount){await cancelDeviceAudit(audit.id);return reply.code(404).send({error:"Active device not found."});}
  await finishDeviceAudit(audit);
  return {success:true};
 });
 ctx.server.post("/connected-devices/:deviceId/activate",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  if(!isDeviceAdministrator(tenant))return reply.code(403).send({error:"Organization administrator permission required."});
  const id=clean(request.params.deviceId,64),device=await repository.devices.findOne({tenantId:tenant.tenantId,id,status:"suspended"});
  if(!device)return reply.code(404).send({error:"Suspended device not found."});
  return reply.code(409).send({error:"A suspended device cannot be reactivated with its previous credential. Generate a new pairing QR code and approve the newly paired device."});
 });

 ctx.server.post("/connected-devices/:deviceId/unlink",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  if(!isDeviceAdministrator(tenant))return reply.code(403).send({error:"Organization administrator permission required to unlink devices."});
  const id=clean(request.params.deviceId,64),filter:any={tenantId:tenant.tenantId,id,status:{$nin:["revoked","unlinked"]}};
  const now=new Date(),invalidatedCredential=createInvalidatedDeviceCredential(),device=await repository.devices.findOne(filter);
  if(!device)return reply.code(404).send({error:"Device not found or already unlinked."});
  const audit=await prepareDeviceAudit(tenant,id,"device.unlinked",device.status,"unlinked");
  if(!audit)return reply.code(503).send({error:"Audit storage is unavailable; the device was not unlinked. Retry shortly."});
  const result=await repository.devices.updateOne(filter,{$set:{status:"unlinked",...invalidatedCredential,grantedCapabilities:[],unlinkedAt:now,unlinkedBy:tenant.userId,updatedAt:now},$addToSet:{pendingAuditEventIds:audit.id}});
  if(!result.matchedCount){await cancelDeviceAudit(audit.id);return reply.code(404).send({error:"Device not found or already unlinked."});}
  await finishDeviceAudit(audit);
  return {success:true};
 });
 ctx.server.delete("/connected-devices/:deviceId",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  if(!isDeviceAdministrator(tenant))return reply.code(403).send({error:"Organization administrator permission required to delete device records."});
  const id=clean(request.params.deviceId,64),device=await repository.devices.findOne({tenantId:tenant.tenantId,id});
  if(!device)return reply.code(404).send({error:"Device not found."});
  await repository.devices.deleteOne({tenantId:tenant.tenantId,id});
  await repository.challenges.updateMany({tenantId:tenant.tenantId,deviceId:id,status:"claimed"},{$set:{status:"cancelled"}});
  return {success:true};
 });
 ctx.server.post("/connected-devices/:deviceId/revoke",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  if(!isDeviceAdministrator(tenant))return reply.code(403).send({error:"Organization administrator permission required to revoke devices."});
  const id=clean(request.params.deviceId,64),filter:any={tenantId:tenant.tenantId,id,status:{$in:["pending","active","suspended"]}},device=await repository.devices.findOne(filter);
  if(!device)return reply.code(404).send({error:"Device not found or access already revoked."});
  const now=new Date(),invalidatedCredential=createInvalidatedDeviceCredential(),audit=await prepareDeviceAudit(tenant,id,"device.revoked",device.status,"revoked");
  if(!audit)return reply.code(503).send({error:"Audit storage is unavailable; the device was not revoked. Retry shortly."});
  const result=await repository.devices.updateOne(filter,{$set:{status:"revoked",...invalidatedCredential,revokedAt:now,revokedBy:tenant.userId,grantedCapabilities:[],updatedAt:now},$addToSet:{pendingAuditEventIds:audit.id}});
  if(!result.matchedCount){await cancelDeviceAudit(audit.id);return reply.code(404).send({error:"Device not found or access already revoked."});}
  await finishDeviceAudit(audit);
  return {success:true};
 });
 ctx.server.patch("/connected-devices/:deviceId",async(request:any,reply:any)=>{
  const tenant=await dashboardTenant(request,reply);if(!tenant)return;
  const id=clean(request.params.deviceId,64),name=clean(request.body?.name,80);if(!name)return reply.code(400).send({error:"A device name is required."});
  const filter:any={tenantId:tenant.tenantId,id,status:{$ne:"revoked"}};if(!isDeviceAdministrator(tenant))filter.ownerUserId=tenant.userId;
  const result=await repository.devices.updateOne(filter,{$set:{name,updatedAt:new Date()}});
  if(!result.matchedCount)return reply.code(404).send({error:"Device not found."});return {success:true};
 });
 ctx.server.post("/connected-devices/device/heartbeat",async(request:any,reply:any)=>{
  const device=await authenticateDevice(request,reply);if(!device)return;
  const now=new Date();await repository.devices.updateOne({tenantId:device.tenantId,id:device.id,status:"active"},{$set:{lastSeenAt:now,updatedAt:now}});
  return {success:true,serverTime:now.toISOString()};
 });
 // Exchange the pairing credential for short-lived tokens. A bounded encrypted response
 // allows the same device to recover if the first HTTP response is lost.
 ctx.server.post("/connected-devices/device/session/exchange",async(request:any,reply:any)=>{
  const authorization=String(request.headers.authorization??"");
  const supplied=authorization.startsWith("Bearer ")?authorization.slice(7).trim():"";
  const requestId=String(request.body?.requestId??"");
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId))return reply.code(400).send({error:"A valid exchange requestId is required."});
  const separator=supplied.indexOf(".");
  if(separator<=0||supplied.length>256)return reply.code(401).send({error:"Invalid device credential."});
  const suppliedCredentialId=supplied.slice(0,separator),suppliedSecret=supplied.slice(separator+1);
  if(!/^[A-Za-z0-9_-]{22}$/.test(suppliedCredentialId)||suppliedSecret.length!==64)return reply.code(401).send({error:"Invalid device credential."});
  const suppliedHash=hashDeviceSecret(suppliedSecret),now=new Date();
  const recovered=await repository.devices.findOne({exchangeRequestId:requestId,exchangeCredentialId:suppliedCredentialId,exchangeCredentialHash:suppliedHash,exchangeResponseExpiresAt:{$gt:now},status:"active"});
  if(recovered?.exchangeResponseEncrypted){
   try{return decryptDeviceSessionPayload(recovered.exchangeResponseEncrypted,secret);}
   catch(error){ctx.logger?.error("Connected Devices exchange response recovery failed",{deviceId:recovered.id,error});return reply.code(500).send({error:"Unable to recover the device session. Contact an administrator."});}
  }
  const device=await authenticateDevice(request,reply);if(!device)return;
  if(device.accessTokenId)return reply.code(409).send({error:"Device session is already established."});
  const tokens=createDeviceSessionTokens(now),invalidated=createInvalidatedDeviceCredential();
  const response={accessToken:tokens.accessToken,accessTokenExpiresAt:tokens.accessTokenExpiresAt.toISOString(),refreshToken:tokens.refreshToken,refreshTokenExpiresAt:tokens.refreshTokenExpiresAt.toISOString()};
  const encrypted=encryptDeviceSessionPayload(response,secret);
  const filter:any={tenantId:device.tenantId,id:device.id,status:"active",credentialHash:device.credentialHash};
  if(device.credentialId)filter.credentialId=device.credentialId;else filter.credentialId={$exists:false};
  const result=await repository.devices.updateOne(filter,{$set:{...invalidated,...tokens,usedRefreshTokens:[],exchangeCredentialId:device.credentialId??"",exchangeCredentialHash:device.credentialHash,exchangeRequestId:requestId,exchangeResponseEncrypted:encrypted,exchangeResponseExpiresAt:tokens.refreshTokenExpiresAt,updatedAt:now}});
  if(!result.matchedCount){
   const retry=await repository.devices.findOne({exchangeRequestId:requestId,exchangeCredentialId:suppliedCredentialId,exchangeCredentialHash:suppliedHash,exchangeResponseExpiresAt:{$gt:new Date()},status:"active"});
   if(retry?.exchangeResponseEncrypted)return decryptDeviceSessionPayload(retry.exchangeResponseEncrypted,secret);
   return reply.code(409).send({error:"Device credential changed. Restore the session and retry."});
  }
  return response;
 });
 // A refresh request carries a stable requestId. Retries with the same old token and
 // requestId receive the same encrypted result; a different requestId is a replay.
 ctx.server.post("/connected-devices/device/session/refresh",async(request:any,reply:any)=>{
  const token=String(request.body?.refreshToken??"").trim(),separator=token.indexOf(".");
  const requestId=String(request.body?.requestId??"");
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId))return reply.code(400).send({error:"A valid refresh requestId is required."});
  if(separator<=0||token.length>256)return reply.code(401).send({error:"Invalid refresh token."});
  const tokenId=token.slice(0,separator),tokenSecret=token.slice(separator+1);
  if(!/^[A-Za-z0-9_-]{22}$/.test(tokenId)||tokenSecret.length!==64)return reply.code(401).send({error:"Invalid refresh token."});
  const now=new Date(),suppliedHash=hashDeviceSecret(tokenSecret);
  const recover=async()=>repository.devices.findOne({lastRefreshTokenId:tokenId,lastRefreshTokenHash:suppliedHash,lastRefreshRequestId:requestId,lastRefreshResponseExpiresAt:{$gt:new Date()},status:"active"});
  let device=await repository.devices.findOne({refreshTokenId:tokenId,status:"active",refreshTokenExpiresAt:{$gt:now}});
  const matches=(expected:string|undefined)=>{if(!expected||!/^[a-f0-9]{64}$/i.test(expected))return false;const a=Buffer.from(expected,"hex"),b=Buffer.from(suppliedHash,"hex");return a.length===b.length&&timingSafeEqual(a,b);};
  if(!device||!matches(device.refreshTokenHash)){
   const recovered=await recover();
   if(recovered?.lastRefreshResponseEncrypted)return decryptDeviceSessionPayload(recovered.lastRefreshResponseEncrypted,secret);
   const replay=await repository.devices.findOne({usedRefreshTokens:{$elemMatch:{id:tokenId,hash:suppliedHash}},status:"active"});
   if(replay){
    const invalidated=createInvalidatedDeviceCredential();
    await repository.devices.updateOne({tenantId:replay.tenantId,id:replay.id,status:"active"},{$set:{status:"revoked",...invalidated,revokedAt:new Date(),revokedBy:"system:refresh-token-reuse",grantedCapabilities:[],updatedAt:new Date()},$unset:{accessTokenId:"",accessTokenHash:"",accessTokenExpiresAt:"",refreshTokenId:"",refreshTokenHash:"",refreshTokenExpiresAt:"",usedRefreshTokens:""}});
    return reply.code(401).send({error:"Refresh token reuse detected. Device session revoked; administrator approval is required."});
   }
   return reply.code(401).send({error:"Refresh token is invalid, expired or revoked."});
  }
  if(!await isConnectedDeviceOwnerActive(access,device)){
   const invalidated=createInvalidatedDeviceCredential();
   await repository.devices.updateOne({tenantId:device.tenantId,id:device.id,status:"active"},{$set:{status:"revoked",...invalidated,revokedAt:new Date(),revokedBy:"system:membership-revoked",grantedCapabilities:[],updatedAt:new Date()},$unset:{accessTokenId:"",accessTokenHash:"",accessTokenExpiresAt:"",refreshTokenId:"",refreshTokenHash:"",refreshTokenExpiresAt:"",usedRefreshTokens:""}});
   return reply.code(401).send({error:"Device owner membership is no longer active."});
  }
  if(!await access.isPluginAvailable(device.tenantId,"connected-devices"))return reply.code(403).send({error:"Connected Devices is no longer available for this company."});
  const next=createDeviceSessionTokens(now);
  const response={accessToken:next.accessToken,accessTokenExpiresAt:next.accessTokenExpiresAt.toISOString(),refreshToken:next.refreshToken,refreshTokenExpiresAt:next.refreshTokenExpiresAt.toISOString()};
  const encrypted=encryptDeviceSessionPayload(response,secret);
  const updated=await repository.devices.updateOne({tenantId:device.tenantId,id:device.id,status:"active",refreshTokenId:tokenId,refreshTokenHash:device.refreshTokenHash,refreshTokenExpiresAt:{$gt:now}},{$set:{accessTokenId:next.accessTokenId,accessTokenHash:next.accessTokenHash,accessTokenExpiresAt:next.accessTokenExpiresAt,refreshTokenId:next.refreshTokenId,refreshTokenHash:next.refreshTokenHash,refreshTokenExpiresAt:next.refreshTokenExpiresAt,lastRefreshTokenId:tokenId,lastRefreshTokenHash:device.refreshTokenHash,lastRefreshRequestId:requestId,lastRefreshResponseEncrypted:encrypted,lastRefreshResponseExpiresAt:next.refreshTokenExpiresAt,updatedAt:now},$push:{usedRefreshTokens:{$each:[{id:tokenId,hash:device.refreshTokenHash}],$slice:-3000}}});
  if(!updated.matchedCount){
   const recovered=await recover();
   if(recovered?.lastRefreshResponseEncrypted)return decryptDeviceSessionPayload(recovered.lastRefreshResponseEncrypted,secret);
   return reply.code(409).send({error:"Refresh token changed concurrently. Retry with the same requestId."});
  }
  return response;
 });
 ctx.server.post("/connected-devices/device/rotate-credential",async(request:any,reply:any)=>{
  const device=await authenticateDevice(request,reply);if(!device)return;
  if(device.accessTokenId)return reply.code(409).send({error:"This device uses a managed session. Use the session refresh endpoint."});
  const next=createDeviceCredential();
  const result=await repository.devices.updateOne({tenantId:device.tenantId,id:device.id,status:"active",...(device.credentialId?{credentialId:device.credentialId}:{credentialHash:device.credentialHash})},{$set:{credentialId:next.credentialId,credentialHash:next.credentialHash,updatedAt:new Date()}});
  if(!result.matchedCount)return reply.code(409).send({error:"Credential changed. Authenticate again and retry."});
  return {credential:next.deviceCredential,rotatedAt:new Date().toISOString()};
 });
 ctx.server.get("/connected-devices/device/me",async(request:any,reply:any)=>{
  const device=await authenticateDevice(request,reply);if(!device)return;
  const [permissions,tenantSettings]=await Promise.all([availablePermissions(device.tenantId),repository.db.collection("connected_device_tenant_settings").findOne({tenantId:device.tenantId})]);
  const availableKeys=new Set<string>(permissions.map((permission:any)=>String(permission.key)));
  const granted=device.grantedCapabilities.filter((key:string)=>availableKeys.has(key));
  return {device:{...publicDevice(device,availableKeys),grantedCapabilities:granted,grantedPermissions:granted,appearance:{templateId:tenantSettings?.templateId==="bee-compact"?"bee-compact":"bee-horizon"}},availablePermissions:permissions};
 });
}
