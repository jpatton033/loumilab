/** Pure same-application routing contract shared by private serving and the public Worker. */
export type RoutingRules={redirects?:{from:string;to:string;status?:301|302|307|308}[];rewrites?:{from:string;to:string}[];notFound?:string};
export function safeAppPath(p:string,absolute=false){return typeof p==='string'&&p.length<=200&&!p.includes('\\')&&!p.includes('\0')&&!p.includes('://')&&!p.startsWith('//')&&!p.split('/').includes('..')&&!/[?#]/.test(p)&&(absolute?p.startsWith('/'):!p.startsWith('/'));}
export function routingErrors(r:unknown):string[]{
 if(r===undefined)return [];if(!r||typeof r!=='object'||Array.isArray(r))return ['routingRules must be an object.'];
 const v=r as RoutingRules;const errors:string[]=[];
 for(const k of ['redirects','rewrites'] as const){const rules=v[k];if(rules===undefined)continue;if(!Array.isArray(rules)||rules.length>20){errors.push('Use no more than 20 routing rules of each type.');continue;}for(const rule of rules){if(!rule||!safeAppPath(rule.from,true)||!safeAppPath(rule.to,k==='redirects'))errors.push('Routing stays inside this app; use safe local paths.');if(k==='redirects'&&rule&&'status' in rule&&! [301,302,307,308].includes(Number(rule.status)))errors.push('Redirect status must be 301, 302, 307 or 308.');if(rule?.from===rule?.to)errors.push('A route cannot point to itself.');}}
 if(v.notFound!==undefined&&(!safeAppPath(v.notFound)||!v.notFound.endsWith('.html')))errors.push('The error page must be an HTML file inside this app.');return errors;
}
export function routeFor(path:string,rules?:RoutingRules):{path:string;redirect?:string;status?:number}{
 const p='/'+path.replace(/^\/+/, '');const redirect=rules?.redirects?.find(r=>r.from===p);if(redirect&&safeAppPath(redirect.to,true))return {path,redirect:redirect.to,status:redirect.status??302};
 const rewrite=rules?.rewrites?.find(r=>r.from===p);return {path:rewrite&&safeAppPath(rewrite.to)?rewrite.to:path};
}
