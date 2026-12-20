import {workspaceAccess} from './runtime-profile.ts';
export function standardRoute(route:string,permissions:readonly string[],pick=false){
 const a=workspaceAccess(permissions);
 if(route==='/analysis')return pick?(a.picks?'pick-chart':'picks-denied'):'analysis';
 if(route==='/expert-picks')return a.picks?'picks':'picks-denied';
 if(route==='/Automation-page'&&!permissions.includes('bot.manage'))return 'unavailable';
 if(['/','/portfolio','/risk','/profit','/flight-recorder','/Automation-page'].includes(route))return a.bots?'bots':a.research?'research':'unavailable';
 if(['/markets','/strategies'].includes(route))return a.bots?'catalogue':a.research?'research':'unavailable';
 if(route==='/alpha-lab')return a.research&&permissions.includes('research.run')?'research':'research-denied';
 if(route==='/integrations')return 'integrations';
 return 'unavailable';
}
export function recoveryLink(issuer='https://auth.solutioneers.in'){
 // Verified hosted portal contract is specific to Central Auth; no invented provider route.
 if(issuer!=='https://auth.solutioneers.in')return undefined;
 return issuer+'/portal/forgot-password';
}
