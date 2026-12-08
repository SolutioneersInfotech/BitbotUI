import {Overview} from "./overview";
import {Workbench} from "./workbench";
import "./terminal.css";

export default function FuturesWorkspace({route}:{route:string}) {
    return <div className="futures-terminal">
        {route==="/alpha-lab"||route==="/Automation-page"?
            <Workbench key={route} mode={route==="/alpha-lab"?"BACKTEST":"PAPER"}/>:<Overview key={route} route={route}/>}
    </div>;
}
