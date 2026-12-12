export function servingStateAllowed(app:{status:string;visibility:string;sharing_scope:string;access_epoch:number}|null,claims:{epoch?:number},suspended:boolean):boolean {
 if(!app||app.status!=="active"||suspended)return false;
 return claims.epoch===undefined ? app.visibility==="link"&&app.sharing_scope==="inherit" : claims.epoch===app.access_epoch;
}
export function servingNeedsIdentity(app:{visibility:string;sharing_scope:string},preview:boolean):boolean {
 return preview||app.visibility!=="link"||app.sharing_scope!=="inherit";
}
