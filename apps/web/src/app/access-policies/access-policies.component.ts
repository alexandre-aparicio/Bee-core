import { CommonModule } from "@angular/common";
import { Component, Input, OnChanges, SimpleChanges } from "@angular/core";
import { FormsModule } from "@angular/forms";

type Policy={id:string;principalType:"membership_role"|"custom_role"|"user";principalId:string;permissionKey:string;effect:"allow"|"deny";scopeType:"tenant"|"organization"|"unit";scopeId?:string;organizationId?:string;createdAt?:string};
type Permission={key:string;label:string;resource?:string;module?:string;action?:string};
type Role={id:string;name:string};
type Organization={id:string;name:string};
type Unit={id:string;name:string};

@Component({
 selector:"bee-access-policies",
 standalone:true,
 imports:[CommonModule,FormsModule],
 templateUrl:"./access-policies.component.html",
 styleUrl:"./access-policies.component.css"
})
export class BeeAccessPoliciesComponent implements OnChanges {
 @Input() tenantId="";
 @Input() role="member";
 @Input() accessToken="";
 loading=false;
 busy=false;
 error="";
 message="";
 policies:Policy[]=[];
 permissions:Permission[]=[];
 customRoles:Role[]=[];
 organizations:Organization[]=[];
 units:Unit[]=[];
 principalType:"membership_role"|"custom_role"|"user"="membership_role";
 principalId="manager";
 permissionKey="";
 effect:"allow"|"deny"="allow";
 scopeType:"tenant"|"organization"|"unit"="tenant";
 scopeId="";
 organizationId="";
 userId="";
 private readonly api="/api";
 get canManage():boolean{return this.role==="owner"||this.role==="super_admin";}
 get canRead():boolean{return ["owner","super_admin","admin","manager"].includes(this.role);}
 ngOnChanges(changes:SimpleChanges):void{if(changes["tenantId"]||changes["role"]||changes["accessToken"])void this.load();}
 private async request(path:string,method="GET",body?:unknown):Promise<any>{
  const response=await fetch(this.api+path,{method,headers:{authorization:"Bearer "+this.accessToken,...(body?{"content-type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const result=await response.json();if(!response.ok)throw new Error(result.error||"Access policy request failed");return result;
 }
 async load():Promise<void>{
  if(!this.tenantId||!this.accessToken||!this.canRead)return;
  this.loading=true;this.error="";
  try{
   const [policyResult,permissionResult,roleResult]=await Promise.all([this.request("/access/policies"),this.request("/access/permissions"),this.request("/access/roles")]);
   this.policies=Array.isArray(policyResult.policies)?policyResult.policies:[];
   this.permissions=Array.isArray(permissionResult.catalog)?permissionResult.catalog:[];
   this.customRoles=Array.isArray(roleResult.customRoles)?roleResult.customRoles:[];
   if(!this.permissionKey&&this.permissions.length)this.permissionKey=this.permissions[0].key;
   try{const result=await this.request("/business-organizations");this.organizations=Array.isArray(result.organizations)?result.organizations:[];}catch{this.organizations=[];}
  }catch(error){this.error=error instanceof Error?error.message:"Could not load access policies";}
  finally{this.loading=false;}
 }
 async selectOrganization():Promise<void>{
  this.scopeId="";this.units=[];
  if(this.scopeType!=="unit"||!this.organizationId)return;
  try{const result=await this.request("/business-organizations/"+encodeURIComponent(this.organizationId)+"/units");this.units=Array.isArray(result.units)?result.units:[];}
  catch(error){this.error=error instanceof Error?error.message:"Could not load organization units";}
 }
 changePrincipalType():void{
  this.principalId=this.principalType==="membership_role"?"manager":"";
 }
 changeScopeType():void{
  this.scopeId="";this.organizationId="";this.units=[];
 }
 async save(event:Event):Promise<void>{
  event.preventDefault();if(!this.canManage||this.busy)return;
  const principalId=this.principalType==="user"?this.userId.trim():this.principalId.trim();
  if(!principalId||!this.permissionKey||(this.scopeType!=="tenant"&&!this.scopeId)){this.error="Complete the principal, permission and scope fields.";return;}
  this.busy=true;this.error="";this.message="";
  const body={principalType:this.principalType,principalId,permissionKey:this.permissionKey,effect:this.effect,scopeType:this.scopeType,...(this.scopeType!=="tenant"?{scopeId:this.scopeId}:{})};
  try{await this.request("/access/policies","POST",body);this.message="Access policy created.";this.userId="";this.changePrincipalType();this.changeScopeType();await this.load();}
  catch(error){this.error=error instanceof Error?error.message:"Could not create access policy";}
  finally{this.busy=false;}
 }
 async disable(policy:Policy):Promise<void>{
  if(!this.canManage||this.busy)return;
  this.busy=true;this.error="";this.message="";
  try{await this.request("/access/policies/"+encodeURIComponent(policy.id),"DELETE");this.message="Access policy disabled.";await this.load();}
  catch(error){this.error=error instanceof Error?error.message:"Could not disable access policy";}
  finally{this.busy=false;}
 }
 permissionLabel(key:string):string{return this.permissions.find(item=>item.key===key)?.label||key;}
 principalLabel(policy:Policy):string{
  if(policy.principalType==="membership_role")return "Membership role · "+policy.principalId;
  if(policy.principalType==="custom_role")return "Custom role · "+(this.customRoles.find(role=>role.id===policy.principalId)?.name||policy.principalId);
  return "User · "+policy.principalId;
 }
 scopeLabel(policy:Policy):string{
  if(policy.scopeType==="tenant")return "Entire Tenant";
  if(policy.scopeType==="organization")return "Organization · "+(this.organizations.find(item=>item.id===policy.scopeId)?.name||policy.scopeId||"");
  return "Unit · "+policy.scopeId;
 }
}
