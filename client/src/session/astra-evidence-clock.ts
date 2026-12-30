/** Technical evidence expires against the same-origin no-store response clock.
 * HTTP Date is rounded down to seconds; use the upper bound, plus all elapsed
 * request time, so a slow or reversed device clock never extends validity. */
export type AstraEvidenceClock={serverAt:number;monotonicAt:number;validUntil:number};
const timestamp=(n:number)=>Number.isSafeInteger(n)&&n>0&&n<=253402300799999;
export function evidenceRemaining(clock:AstraEvidenceClock,monotonic=performance.now(),wall=Date.now()){
    const elapsed=monotonic-clock.monotonicAt;
    if(!Number.isFinite(elapsed)||elapsed<0||!Number.isFinite(wall))return 0;
    return Math.max(0,clock.validUntil-Math.max(wall,clock.serverAt+elapsed));
}
export function evidenceClock(date:string|null,until:number,monotonicAt:number,monotonic=performance.now(),wall=Date.now()):AstraEvidenceClock|null{
    if(!date||!/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(date))return null;
    const serverAt=Date.parse(date)+1000;
    if(!timestamp(serverAt)||new Date(serverAt-1000).toUTCString()!==date||!timestamp(until)||until>serverAt+901000||!Number.isFinite(monotonicAt)||monotonicAt<0)return null;
    const clock={serverAt,monotonicAt,validUntil:until};
    return evidenceRemaining(clock,monotonic,wall)>0?clock:null;
}
