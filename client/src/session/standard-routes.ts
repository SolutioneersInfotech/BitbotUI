import {workspaceAccess} from './runtime-profile.ts';
export const destinations={
 "/":"Command Center", "/Automation-page":"Automation Studio", "/markets":"Markets",
 "/strategies":"Strategies", "/portfolio":"Portfolio Intelligence", "/risk":"Risk Guardian",
 "/profit":"Profit Manager", "/flight-recorder":"Flight Recorder"
} as const;
export type Destination=keyof typeof destinations;
export function isDestination(route:string):route is Destination{
 return Object.hasOwn(destinations,route);
}
export function standardRoute(route:string,permissions:readonly string[],pick=false){
 const a=workspaceAccess(permissions);
 if(route==='/analysis')return pick?(a.picks?'pick-chart':'picks-denied'):'analysis';
 // The authenticated Picks shell itself exposes no private market or synthetic data.
 if(route==='/expert-picks')return 'picks';
 // Public display data has its own account.read gate, independent of bot or research access.
 if(route==='/markets')return route;
 if(route==='/Automation-page'&&!permissions.includes('bot.manage'))return 'unavailable';
 if(isDestination(route))return a.bots?route:a.research?'research':'unavailable';
 if(route==='/alpha-lab')return a.research&&permissions.includes('research.run')?'research':'research-denied';
 if(route==='/integrations')return 'integrations';
 if(route==='/settings')return 'settings';
 return 'unavailable';
}
export function recoveryLink(issuer='https://auth.solutioneers.in'){
 // Verified hosted portal contract is specific to Central Auth; no invented provider route.
 if(issuer!=='https://auth.solutioneers.in')return undefined;
 return issuer+'/portal/forgot-password';
}
