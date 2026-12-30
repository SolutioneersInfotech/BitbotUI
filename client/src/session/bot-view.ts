export type LayoutScope="automation"|"strategies"|"brokers";
export function readList(scope:LayoutScope="automation"){
    try{return localStorage.getItem(`tradeastra.${scope}.view`)==="list";}catch{return false;}
}
export function saveList(list:boolean,scope:LayoutScope="automation"){
    try{localStorage.setItem(`tradeastra.${scope}.view`,list?"list":"grid");}catch{/* Keep the current in-memory choice. */}
}
