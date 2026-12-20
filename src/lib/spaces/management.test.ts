import { describe,it,expect } from 'vitest';
import { publicConfigErrors,shareVisibility,requiresReview,cloneAllowed,riskChangeAllowed } from '../../../supabase/functions/_shared/spacesManagement';
import { sellingPrice,expenseTotal } from './demoTools';
describe('Spaces public configuration',()=>{
 it('accepts intentional public text',()=>expect(publicConfigErrors([{name:'VITE_TITLE',value:'Welcome'}])).toEqual([]));
 it('refuses private credential names',()=>expect(publicConfigErrors([{name:'VITE_PRIVATE_KEY',value:'private'}])).not.toEqual([]));
 it('refuses private key values',()=>expect(publicConfigErrors([{name:'VITE_TITLE',value:'-----BEGIN RSA PRIVATE KEY-----'}])).not.toEqual([]));
 it('refuses duplicates',()=>expect(publicConfigErrors([{name:'VITE_A',value:'a'},{name:'VITE_A',value:'b'}])).not.toEqual([]));
});
describe('Spaces governed sharing',()=>{
 it('selected sharing is never public',()=>expect(shareVisibility('selected')).toBe('private'));
 it('organization sharing is not a public link',()=>expect(shareVisibility('organization')).toBe('workspace'));
 it('high risk contributor requires review',()=>expect(requiresReview(false,3,2)).toBe(true));
 it('workspace approval applies to contributors',()=>expect(requiresReview(true,1,2)).toBe(true));
 it('administrators can decide a high risk deploy',()=>expect(requiresReview(true,3,3)).toBe(false));
 it('contributors can raise but not lower the risk level',()=>{expect(riskChangeAllowed(1,3,2)).toBe(true);expect(riskChangeAllowed(3,1,2)).toBe(false);expect(riskChangeAllowed(3,3,2)).toBe(true);});
 it('administrators can lower the risk level',()=>expect(riskChangeAllowed(3,1,3)).toBe(true));
 it('cloning needs visible listing, permission and compiled files',()=>{expect(cloneAllowed(true,true,true)).toBe(true);expect(cloneAllowed(false,true,true)).toBe(false);expect(cloneAllowed(true,false,true)).toBe(false);expect(cloneAllowed(true,true,false)).toBe(false);});
});
describe('working static examples',()=>{
 it('uses gross margin, not markup',()=>expect(sellingPrice(30,40)).toBe(50));
 it('rejects impossible 100 percent margin',()=>expect(()=>sellingPrice(30,100)).toThrow());
 it('adds actual expense inputs',()=>expect(expenseTotal([10,20,30])).toBe(60));
 it('refuses negative expense',()=>expect(()=>expenseTotal([10,-1])).toThrow());
});

import { routingErrors,routeFor } from '../../../supabase/functions/_shared/spacesRouting';
import { servingStateAllowed,servingNeedsIdentity } from '../../../supabase/functions/_shared/spacesServing';
describe('same-application routing',()=>{
 it('refuses redirects to another origin',()=>expect(routingErrors({redirects:[{from:'/old',to:'https://example.com'}]})).not.toEqual([]));
 it('refuses paths escaping an application',()=>expect(routingErrors({rewrites:[{from:'/old',to:'../another-app/index.html'}]})).not.toEqual([]));
 it('resolves validated local redirects',()=>expect(routeFor('old',{redirects:[{from:'/old',to:'/new',status:301}]})).toEqual({path:'old',redirect:'/new',status:301}));
 it('rewrites only to app-relative files',()=>expect(routeFor('about',{rewrites:[{from:'/about',to:'pages/about.html'}]})).toEqual({path:'pages/about.html'}));
});
describe('private serving state',()=>{
 const app={status:'active',visibility:'private',sharing_scope:'inherit',access_epoch:2};
 it('revokes tokens after a sharing epoch change',()=>expect(servingStateAllowed(app,{epoch:1},false)).toBe(false));
 it('suspension denies every file',()=>expect(servingStateAllowed(app,{epoch:2},true)).toBe(false));
 it('retirement denies every file',()=>expect(servingStateAllowed({...app,status:'archived'},{epoch:2},false)).toBe(false));
 it('legacy public tokens do not open private apps',()=>expect(servingStateAllowed(app,{},false)).toBe(false));
 it('private and preview files require current identity',()=>{expect(servingNeedsIdentity(app,false)).toBe(true);expect(servingNeedsIdentity({visibility:'link',sharing_scope:'inherit'},true)).toBe(true);});
});

import { versionChanges } from '../../../supabase/functions/_shared/spacesVersions';
describe('actual version differences',()=>{
 it('reports added, removed and changed compiled files',()=>expect(versionChanges({'old.html':{bytes:5,sha256:'a'},'index.html':{bytes:10,sha256:'b'}},{'new.html':{bytes:6,sha256:'c'},'index.html':{bytes:12,sha256:'d'}})).toEqual({available:true,added:['new.html'],removed:['old.html'],changed:['index.html'],bytes_before:15,bytes_after:18}));
 it('does not fabricate differences for legacy versions',()=>expect(versionChanges(null,{}).available).toBe(false));
});

import {validateManifest} from './spec';
describe('declared specification metadata',()=>{
 const base={specVersion:'1.1',name:'Example',version:'1.0.0',type:'static',entry:'index.html'};
 it('refuses documentation outside the application',()=>expect(validateManifest({...base,documentation:{path:'../private.md'}}).ok).toBe(false));
 it('keeps declared browser capabilities separate from security grants',()=>{const r=validateManifest({...base,permissions:['forms'],resources:{storageMb:5}});expect(r.ok).toBe(true);expect(r.warnings.some(w=>w.includes('not grants'))).toBe(true);});
 it('refuses unsupported browser privilege declarations',()=>expect(validateManifest({...base,permissions:['read-loumilab-session']}).ok).toBe(false));
});
