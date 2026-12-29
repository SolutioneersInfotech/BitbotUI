import type {components} from "../api/futures.generated";
type SyntheticFrame=components["schemas"]["ExpertPickChartFrame"];
export type ChartFrame=Omit<SyntheticFrame,"levels">&{
    levels:Omit<SyntheticFrame["levels"],"targets">&{targets:{id:string;price:string}[]};
};
const timestamp=(value:string)=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)&&
    Number.isFinite(Date.parse(value))&&new Date(value).toISOString()===value;
const price=(value:string)=>/^-?\d+(\.\d+)?$/.test(value)&&Number.isFinite(Number(value));
// Compare supplied decimals exactly, including differences beyond display precision.
function compare(a:string,b:string) {
    const scale=Math.max(a.split(".")[1]?.length??0,b.split(".")[1]?.length??0);
    const integer=(v:string)=>{const [whole,fraction=""]=v.split(".");return BigInt(whole+fraction.padEnd(scale,"0"));};
    return integer(a)<integer(b)?-1:integer(a)>integer(b)?1:0;
}
export function authorizedFrame(frame:ChartFrame|undefined,id:string,revision:string) {
    if(!frame||frame.pickId!==id||frame.revision!==revision||!timestamp(frame.asOf))return undefined;
    if(!frame.series.length||frame.series.some((bar,i)=>!timestamp(bar.closesAt)||!timestamp(bar.availableAt)||
        bar.availableAt>frame.asOf||bar.closesAt>bar.availableAt||
        (i>0&&bar.closesAt<=frame.series[i-1].closesAt)||
        ![bar.high,bar.low,bar.close].every(price)||compare(bar.low,bar.close)>0||compare(bar.close,bar.high)>0))return undefined;
    const levels=frame.levels;
    if(![levels.entryRange.low,levels.entryRange.high,levels.stop,...levels.targets.map(t=>t.price)].every(price)||
        compare(levels.entryRange.low,levels.entryRange.high)>0)return undefined;
    return frame;
}
export type Renderer="classic"|"astra";
export function chooseRenderer(enabled:boolean,requested:string,failed=false):Renderer {
    return enabled&&requested==="astra"&&!failed?"astra":"classic";
}
export type ChartView={from:number;to:number;selected:number};
export function initialChartView(frame:ChartFrame):ChartView {
    return {from:Date.parse(frame.series[0].closesAt)/1000,to:Date.parse(frame.series.at(-1)!.closesAt)/1000,selected:0};
}

export function frameIdentity(frame:ChartFrame) {
    return JSON.stringify([frame.pickId,frame.revision,frame.dataHash]);
}
export function safeChartView(frame:ChartFrame,view:ChartView):ChartView {
    const initial=initialChartView(frame);
    return {...view,selected:Number.isInteger(view.selected)&&view.selected>=0&&view.selected<frame.series.length?view.selected:initial.selected};
}
