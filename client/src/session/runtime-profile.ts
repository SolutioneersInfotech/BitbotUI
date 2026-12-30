export function standardProfile(env:Record<string,unknown>,protocol:string){
 return env.VITE_B15_STANDARD==='1'&&env.VITE_B04_SESSION_API==='1'&&env.VITE_B11_DEMO!=='1'&&env.VITE_B14_STAGING!=='1'&&protocol==='https:';
}
export function workspaceAccess(permissions:readonly string[]=[]){
 return {research:permissions.includes('research.read'),bots:permissions.includes('bot.manage')&&permissions.includes('audit.read'),picks:permissions.includes('picks.read')};
}

/** Mirrors only potential server inbox eligibility. Backend scope and grants remain authoritative. */
export function notificationAccess(permissions:readonly string[]=[]){
 const {bots,picks}=workspaceAccess(permissions);
 return permissions.includes("account.read")&&(bots||picks);
}
