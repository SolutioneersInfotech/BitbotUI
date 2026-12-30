export type Role="owner"|"admin"|"analyst"|"viewer";
type Person={id:string;role:Exclude<Role,"owner">};
export type Team={role:Role;members:Person[];invitations:(Person&{expires:string})[];
    saved:{environment:string;revision:string}[];protectedStorage:boolean;invited:boolean;canRenameWorkspace?:boolean};
export type Change={action:"invite";role:"viewer"|"analyst"}|{action:"role";id:string;role:Person["role"]}|
    {action:"remove"|"cancel";id:string}|{action:"join";token:string|null}|{action:"dismiss"}|
    {action:"rename";name:string}|{action:"forget";environment:string;previous:string}|
    {action:"save";environment:string;previous:string|null;accountId:string;expires:number;consent:boolean;credentials:Record<string,string>};
const uuid=(v:unknown)=>typeof v==="string"&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(v);
const person=(x:Person)=>x&&uuid(x.id)&&["admin","viewer","analyst"].includes(x.role);
export function validTeam(data:unknown):data is Team{
    const t=data as Team;
    return !!t&&["owner","admin","viewer","analyst"].includes(t.role)&&typeof t.protectedStorage==="boolean"&&
      typeof t.invited==="boolean"&&(t.canRenameWorkspace===undefined||typeof t.canRenameWorkspace==="boolean")&&Array.isArray(t.invitations)&&t.invitations.every(i=>person(i)&&Number.isFinite(Date.parse(i.expires)))&&
      Array.isArray(t.members)&&t.members.every(person)&&Array.isArray(t.saved)&&t.saved.every(i=>i&&typeof i.environment==="string"&&uuid(i.revision));
}
export function validChange(action:Change["action"],data:unknown):data is {tenantId?:string;token?:string}{
    if(!data||typeof data!=="object"||Array.isArray(data))return false;
    const {token,tenantId}=data as {token?:string;tenantId?:string};
    return action==="invite"?typeof token==="string"&&/^[A-Za-z0-9_-]{43}$/.test(token):
        action==="join"?uuid(tenantId):!Object.keys(data).length;
}
export const invitation=()=>location.pathname==="/integrations"?/^#join=([A-Za-z0-9_-]{43})$/.exec(location.hash)?.[1]:undefined;

export const validWorkspaceName=(name:string)=>name===name.trim()&&Array.from(name).length>=1&&Array.from(name).length<=80&&!new RegExp("[\\p{Cc}\\p{Cf}\\p{Cs}]","u").test(name);

export type PersonalProfile={displayName:string|null};
export function validPersonalProfile(data:unknown):data is PersonalProfile{
    if(!data||typeof data!=="object"||Array.isArray(data)||Object.keys(data).length!==1||!Object.hasOwn(data,"displayName"))return false;
    const {displayName} = data as PersonalProfile;
    return displayName===null||typeof displayName==="string"&&validWorkspaceName(displayName);
}
