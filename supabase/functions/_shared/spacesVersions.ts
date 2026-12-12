export type FileManifest=Record<string,{bytes:number;sha256:string}>;
export function versionChanges(before:FileManifest|null,after:FileManifest|null){
 if(!before||!after)return {available:false,reason:"One version predates file fingerprinting. Upload a fresh version to enable comparisons."};
 const added=Object.keys(after).filter(p=>!(p in before));const removed=Object.keys(before).filter(p=>!(p in after));const changed=Object.keys(after).filter(p=>p in before&&after[p].sha256!==before[p].sha256);
 return {available:true,added,removed,changed,bytes_before:Object.values(before).reduce((s,f)=>s+f.bytes,0),bytes_after:Object.values(after).reduce((s,f)=>s+f.bytes,0)};
}
