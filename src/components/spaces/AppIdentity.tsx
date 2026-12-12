export function AppIdentity({name,iconUrl}:{name:string;iconUrl?:string|null}){
 let safe:string|undefined;try{if(iconUrl){const url=new URL(iconUrl);if(url.protocol==='https:'&&!url.username&&!url.password)safe=url.href;}}catch{/* use the name-derived mark */}
 return <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border bg-muted font-hero text-lg" aria-hidden="true">{safe?<img src={safe} alt="" className="size-full object-cover" referrerPolicy="no-referrer"/>:name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase()}</span>;
}
