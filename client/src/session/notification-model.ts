import type {components} from "../api/futures.generated";
type Models=components["schemas"];

/** The scoped server contract maps these sources to truthful modes and provenance. */
export function coherentNotificationPage(page:Models["NotificationPage"],filter:Models["NotificationFilter"],permissions:readonly string[]){
    const ids=new Set<string>();
    const picks=permissions.includes("picks.read"),bots=permissions.includes("bot.manage")&&permissions.includes("audit.read");
    if(!Number.isSafeInteger(page.unreadCount)||page.unreadCount<page.items.filter(item=>!item.read).length||
        (filter.cursor!==undefined&&page.nextCursor===filter.cursor))return false;
    return page.items.every(item=>{
        const testnet=item.source==="testnet"||item.source==="market";
        const hypothetical=item.source==="synthetic"||item.source==="market";
        if(!(hypothetical?picks:bots)||ids.has(item.id)||item.environment!==(testnet?"india-testnet":"PAPER")||
            item.provider!==(testnet?"delta-india":"simulation")||item.hypothetical!==hypothetical||
            page.muted.includes(item.category)||(filter.category&&filter.category!==item.category)||
            (filter.severity&&filter.severity!==item.severity))return false;
        ids.add(item.id);return true;
    });
}
