import { describe,it,expect } from 'vitest';
import { publicConfigErrors,shareVisibility,requiresReview,cloneAllowed } from '../../../supabase/functions/_shared/spacesManagement';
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
 it('cloning needs visible listing, permission and compiled files',()=>{expect(cloneAllowed(true,true,true)).toBe(true);expect(cloneAllowed(false,true,true)).toBe(false);expect(cloneAllowed(true,false,true)).toBe(false);expect(cloneAllowed(true,true,false)).toBe(false);});
});
describe('working static examples',()=>{
 it('uses gross margin, not markup',()=>expect(sellingPrice(30,40)).toBe(50));
 it('rejects impossible 100 percent margin',()=>expect(()=>sellingPrice(30,100)).toThrow());
 it('adds actual expense inputs',()=>expect(expenseTotal([10,20,30])).toBe(60));
 it('refuses negative expense',()=>expect(()=>expenseTotal([10,-1])).toThrow());
});
