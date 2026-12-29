const key="tradeastra.automation.view";
export function readList(){
    try{return localStorage.getItem(key)==="list";}catch{return false;}
}
export function saveList(list:boolean){
    try{localStorage.setItem(key,list?"list":"grid");}catch{/* Keep the current in-memory choice. */}
}
