import type {components} from "../api/futures.generated";
export type ChartFrame=components["schemas"]["ExpertPickChartFrame"];
export function authorizedFrame(frame:ChartFrame|undefined,id:string,revision:string) {
    if(!frame||frame.pickId!==id||frame.revision!==revision)return undefined;
    if(!frame.series.length||frame.series.some((bar,i)=>!Number.isFinite(Date.parse(bar.closesAt))||
        Date.parse(bar.availableAt)>Date.parse(frame.asOf)||Date.parse(bar.closesAt)>Date.parse(frame.asOf)||
        (i>0&&bar.closesAt<=frame.series[i-1].closesAt)||
        ![bar.high,bar.low,bar.close].every(v=>Number.isFinite(Number(v)))))return undefined;
    return frame;
}
