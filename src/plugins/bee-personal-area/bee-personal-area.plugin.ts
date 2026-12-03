import type { BeePlugin } from "../../core/types.js";
import type { Collection, Db } from "mongodb";
import { resolveTenantContext } from "../../core/tenant-context.js";

type User={id:string;email:string;enabled:boolean};
type Link={tenantId:string;userId:string;partyId:string};
type Party={id:string;tenantId:string;type:"person"|"business";status:string;displayName:string;person?:{legalFirstName?:string;legalLastName?:string;preferredName?:string};business?:{legalName?:string;tradingName?:string}};
type Relationship={id:string;tenantId:string;fromPartyId:string;toPartyId:string;type:string;status:string;title?:string;department?:string;validFrom:Date;endedAt?:Date};
type Preferences={tenantId:string;userId:string;locale:"es"|"en";timeZone:string;emailNotifications:boolean;updatedAt:Date};
const validTimeZone=(value:unknown):value is string=>{
 if(typeof value!=="string"||value.length>80)return false;
 try{new Intl.DateTimeFormat("en-US",{timeZone:value});return true;}catch{return false;}
};
export const beePersonalAreaPlugin:BeePlugin={
 manifest:{
  name:"bee-personal-area",version:"0.1.0",
  description:"Secure self-service personal portal for authenticated people and their own business relationships.",
  dependencies:["auth","organizations","bee-identity","bee-relationships","bee-accounts"],
  requiredServices:["mongoDbName","sessionIdSecret"],scope:"tenant",activationPolicy:"automatic",apiPrefixes:["/personal-area"]
 },
 async initialize(ctx){
  const db:Db=ctx.mongoClient.db(String(ctx.config.mongoDbName??"bee_core"));
  const secret=String(ctx.config.sessionIdSecret??"");
  if(secret.length<32)throw new Error("Bee Personal Area requires the session resource ID secret.");
  const users:Collection<User>=db.collection("users");
  const links:Collection<Link>=db.collection("account_identity_links");
  const parties:Collection<Party>=db.collection("identity_parties");
  const relationships:Collection<Relationship>=db.collection("identity_relationships");
  const preferences:Collection<Preferences>=db.collection("personal_area_preferences");
  await Promise.all([
   preferences.createIndex({tenantId:1,userId:1},{unique:true,name:"personal_area_preferences_tenant_user_unique"}),
   preferences.createIndex({updatedAt:1},{name:"personal_area_preferences_updated"})
  ]);
  const authorize=async(request:any,reply:any,write=false)=>{
   let claims:any;try{claims=await request.jwtVerify();}catch{reply.code(401).send({error:"Authentication required"});return null;}
   if(claims?.client!=="public"||typeof claims?.sub!=="string"){reply.code(403).send({error:"Personal Area requires a public-client session"});return null;}
   const context=await resolveTenantContext(db,claims,{},secret);
   if(!context?.tenantId||!context?.userId||context.client!=="public"){reply.code(403).send({error:"Active personal account and Tenant membership required"});return null;}
   const requiredPermission=write?"bee-personal-area.write":"bee-personal-area.read";
   if(!Array.isArray(context.permissions)||!context.permissions.includes(requiredPermission)){reply.code(403).send({error:"Personal Area permission denied"});return null;}
   const user=await users.findOne({id:context.userId,enabled:true});
   if(!user){reply.code(404).send({error:"Active personal account not found"});return null;}
   const link=await links.findOne({tenantId:context.tenantId,userId:context.userId});
   if(!link){reply.code(409).send({error:"Personal identity has not been linked yet. Open the account profile first."});return null;}
   const person=await parties.findOne({tenantId:context.tenantId,id:link.partyId,type:"person",status:"active"});
   if(!person){reply.code(404).send({error:"Personal identity is unavailable"});return null;}
   return {tenantId:context.tenantId,userId:context.userId,user,person};
  };
  ctx.server.get("/personal-area/health",async()=>({status:"ok",module:"bee-personal-area",version:"0.1.0"}));
  ctx.server.get("/personal-area/me",async(request:any,reply:any)=>{
   const auth=await authorize(request,reply);if(!auth)return;
   const saved=await preferences.findOne({tenantId:auth.tenantId,userId:auth.userId});
   return {
    person:{id:auth.person.id,displayName:auth.person.displayName,person:auth.person.person??{}},
    account:{email:auth.user.email},
    preferences:{locale:saved?.locale??"es",timeZone:saved?.timeZone??"Europe/Madrid",emailNotifications:saved?.emailNotifications??true}
   };
  });
  ctx.server.get("/personal-area/relationships",async(request:any,reply:any)=>{
   const auth=await authorize(request,reply);if(!auth)return;
   const rows=await relationships.find({tenantId:auth.tenantId,fromPartyId:auth.person.id,status:"active",type:{$in:["employment","representative","commercial_contact","contact_person","owner"]}}).sort({validFrom:-1}).limit(200).toArray();
   const businessIds=[...new Set(rows.map(row=>row.toPartyId))];
   const businesses=businessIds.length?await parties.find({tenantId:auth.tenantId,id:{$in:businessIds},type:"business",status:"active"}).toArray():[];
   const byId=new Map(businesses.map(item=>[item.id,item]));
   return {relationships:rows.flatMap(row=>{
    const business=byId.get(row.toPartyId);if(!business)return [];
    return [{id:row.id,type:row.type,title:row.title,department:row.department,validFrom:row.validFrom,business:{id:business.id,displayName:business.displayName,legalName:business.business?.legalName,tradingName:business.business?.tradingName}}];
   })};
  });
  ctx.server.patch("/personal-area/preferences",async(request:any,reply:any)=>{
   const auth=await authorize(request,reply,true);if(!auth)return;
   const body=request.body??{};
   const locale=body.locale===undefined?undefined:body.locale;
   const timeZone=body.timeZone===undefined?undefined:body.timeZone;
   const emailNotifications=body.emailNotifications===undefined?undefined:body.emailNotifications;
   if((locale!==undefined&&locale!=="es"&&locale!=="en")||(timeZone!==undefined&&!validTimeZone(timeZone))||(emailNotifications!==undefined&&typeof emailNotifications!=="boolean"))return reply.code(400).send({error:"Supported preferences: locale (es/en), valid IANA timeZone and boolean emailNotifications"});
   if(locale===undefined&&timeZone===undefined&&emailNotifications===undefined)return reply.code(400).send({error:"At least one supported preference is required"});
   const now=new Date();
   const set:Record<string,unknown>={updatedAt:now};
   if(locale!==undefined)set.locale=locale;
   if(timeZone!==undefined)set.timeZone=timeZone;
   if(emailNotifications!==undefined)set.emailNotifications=emailNotifications;
   await preferences.updateOne({tenantId:auth.tenantId,userId:auth.userId},{$set:set,$setOnInsert:{tenantId:auth.tenantId,userId:auth.userId}},{upsert:true});
   const saved=await preferences.findOne({tenantId:auth.tenantId,userId:auth.userId});
   return {preferences:{locale:saved?.locale??"es",timeZone:saved?.timeZone??"Europe/Madrid",emailNotifications:saved?.emailNotifications??true}};
  });
  ctx.logger.info("Bee Personal Area initialized: authenticated self-service portal ready.");
 }
};
