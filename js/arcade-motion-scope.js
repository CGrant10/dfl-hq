import {readPageChoice} from './page-disclosure.js';

// Shared permission and cancellation for decorative arcade effects.
export function arcadeMotionScope({motion=()=>true}={}) {
 const bindings=new AbortController(),media=matchMedia('(prefers-reduced-motion: reduce)'),running=new Set();
 let stopped=false;
 const allowed=()=>!stopped&&motion()&&!media.matches&&!document.hidden&&document.documentElement.dataset.uiMotion!=='off'&&readPageChoice('gameday-motion',['on','off'],'on')!=='off';
 const clear=()=>{for(const cleanup of [...running])cleanup()};
 const changed=()=>{if(!allowed())clear()};
 for(const [target,event,handler]of [[document,'visibilitychange',clear],[window,'pagehide',clear],[window,'resize',clear],[window,'dfl:ui-motion-change',changed]])target.addEventListener(event,handler,{signal:bindings.signal});
 media.addEventListener('change',changed);
 return {allowed,clear,own(cleanup){running.add(cleanup);return()=>running.delete(cleanup)},stop(){stopped=true;clear();bindings.abort();media.removeEventListener('change',changed)}};
}

