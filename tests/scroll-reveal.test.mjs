import test from 'node:test';
import assert from 'node:assert/strict';
import { setupScrollReveal } from '../src/lib/scroll-reveal.ts';
function fixture(reduced=false){
 let callback,change; const calls=[];
 const animation={cancel(){calls.push('cancel');},addEventListener(){}};
 const target={animate(){calls.push('animate');return animation;}};
 const preference={matches:reduced,addEventListener(type,fn){change=fn;},removeEventListener(){calls.push('remove');}};
 const browser={matchMedia:()=>preference,IntersectionObserver:class{constructor(fn){callback=fn;}observe(){}unobserve(){calls.push('unobserve');}disconnect(){calls.push('disconnect');}}};
 return {browser,root:{querySelectorAll:()=>[target]},calls,enter:()=>callback([{target,isIntersecting:true}]),leave:()=>callback([{target,isIntersecting:false}]),reduce:()=>{preference.matches=true;change();}};
}
test('reveal plays only once after an element enters the viewport',()=>{
 assert.equal(typeof setupScrollReveal,'function');const f=fixture();const dispose=setupScrollReveal(f.root,f.browser);
 f.leave();assert.deepEqual(f.calls,[]);f.enter();f.enter();assert.equal(f.calls.filter(x=>x==='animate').length,1);dispose();assert.ok(f.calls.includes('disconnect'));
});
test('reduced motion skips animation and missing observer leaves content alone',()=>{
 assert.equal(typeof setupScrollReveal,'function');const f=fixture(true);setupScrollReveal(f.root,f.browser)();assert.ok(!f.calls.includes('animate'));
 const other=fixture();delete other.browser.IntersectionObserver;setupScrollReveal(other.root,other.browser)();assert.deepEqual(other.calls,[]);
});
test('changing to reduced motion cancels active effects and stops further reveals',()=>{
 assert.equal(typeof setupScrollReveal,'function');const f=fixture();const dispose=setupScrollReveal(f.root,f.browser);f.enter();f.reduce();assert.ok(f.calls.includes('cancel'));assert.ok(f.calls.includes('disconnect'));dispose();assert.ok(f.calls.includes('remove'));
});
