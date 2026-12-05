// Legacy bot notices lack the authorized D03 stream envelope. Keep consumers offline
// until the backend admits bot.lifecycle through the session-owned stream manager.
export default function useBotWs(_options: {
  onTrade?: (payload: {botId?:string;side:string;createdAt:string;price:number;amount:number;pnl?:number}) => void;
  onRuntime?: (payload: {botId:string;unrealizedPnl?:number}) => void;
  url?: string;
}) {
  const unavailable = (_botId: string) => {};
  return { subscribe: unavailable, unsubscribe: unavailable };
}
