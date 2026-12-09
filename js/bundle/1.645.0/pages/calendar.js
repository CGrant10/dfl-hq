import{Br as e,F as t,I as n,Jr as r,Kr as i,L as a,Nn as o,P as s,R as c,Rr as l,Vr as u,Wr as d,Xr as f,kn as p,qt as m,z as h}from"../app-core-BxM46eGj.js";var g=`events`;async function _(e){new URLSearchParams(location.hash.split(`?`)[1]||``).has(`event`)&&(g=`events`),e.innerHTML=`
    <header class="utility-head"><small>LEAGUE SCHEDULE</small><h1>Calendar</h1></header>
    <div class="tabs" id="cal-tabs">
      <button data-tab="events" class="${g===`events`?`on`:``}">Events</button>
      <button data-tab="side"   class="${g===`side`?`on`:``}">Side Events</button>
    </div>
    <div id="cal-body"></div>
  `;let t=e.querySelector(`#cal-body`);h(t,()=>v(t,e)),e.querySelector(`#cal-tabs`).addEventListener(`click`,n=>{let r=n.target.closest(`button[data-tab]`);r&&(g=r.dataset.tab,e.querySelectorAll(`#cal-tabs button`).forEach(e=>e.classList.toggle(`on`,e.dataset.tab===g)),v(t,e))}),await v(t,e)}async function v(t,n){if(navigator.onLine===!1){t.innerHTML=e(Error(`Offline`));return}t.innerHTML=i();try{g===`events`?await y(t):await T(t,n)}catch(n){t.innerHTML=e(n)}}async function y(e){let{data:n,error:r}=await p().from(`events`).select(`*`).order(`event_date`,{ascending:!0});if(r)throw r;let i=new Date().toISOString().slice(0,10),a=c(`events`,n),o=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`event`);if(o&&!a.some(e=>String(e.id)===o)){e.innerHTML=`<section class="state" role="status">This event is no longer available. <a class="linkbtn" href="#/calendar">All events →</a></section>`;return}let u=a.filter(e=>e.event_date>=i),d=a.filter(e=>e.event_date<i).reverse();e.innerHTML=`
    ${u.length?`<div class="card schedule">${u.map((e,t)=>b(e,!0,t===0)).join(``)}</div>`:l(`Nothing scheduled`)}
    ${t()?`<div class="row-end">${s(`events`,`Add event`)}</div>`:``}
    ${d.length?`
      <h2 class="section-title">Past<span class="count">${d.length}</span></h2>
      <div class="card schedule is-past">${d.map(e=>b(e,!1,!1)).join(``)}</div>`:``}
  `}function b(e,t,i=!1){let o=new Date(String(e.event_date).length===10?e.event_date+`T12:00:00`:e.event_date),s=isNaN(o)?``:o.toLocaleDateString(void 0,{month:`short`}),c=isNaN(o)?`?`:o.getDate();return`
    <div data-story-event="${u(e.id)}" ${new URLSearchParams(location.hash.split(`?`)[1]||``).get(`event`)===String(e.id)?`data-route-focus tabindex="-1"`:``} class="evrow ${i?`next`:``} ${a(`events`,e)}">
      <div class="evdate" aria-hidden="true">
        <span class="evmon">${u(s)}</span>
        <span class="evday">${u(c)}</span>
      </div>
      <div class="evbody">
        <div class="evtop">
          ${i?`<span class="ev-next-tag">Next</span>`:``}
          <span class="evtitle">${u(e.title)}</span>
          <span class="pill ${t?`green`:`grey`}">${u(r(e.event_date))}</span>
        </div>
        <div class="evwhen">${u(d(e.event_date,e.event_time))}</div>
        ${e.description?`<div class="evnote">${u(e.description)}</div>`:``}
        ${n(`events`,e,{compact:!0})}
      </div>
    </div>`}var x=!1;async function S(){let e=await p().from(`side_event_signups`).select(`side_event_id, member_id, username`);return e.error?/member_id/.test(e.error.message||``)?(x=!0,p().from(`side_event_signups`).select(`side_event_id, username`)):e:(x=!1,e)}function C(e,t){return(e.member_id==null?null:t.get(String(e.member_id)))?.display_name||e.username||`Someone`}function w(e,t){return t?e.member_id==null?String(e.username||``).trim().toLowerCase()===String(t.display_name||``).trim().toLowerCase():String(e.member_id)===String(t.id):!1}async function T(e,r){let i=m(),[d,h,g]=await Promise.all([p().from(`side_events`).select(`*`).order(`created_at`,{ascending:!1}),S(),p().from(`members`).select(`id, display_name`)]);if(d.error||h.error)throw d.error||h.error;let _=c(`side_events`,d.data||[]),y=h.data||[],b=new Map((g.data||[]).map(e=>[String(e.id),e])),T=t()?`<div class="row-end">${s(`side_events`,`Add side event`)}</div>`:``;if(!_.length){e.innerHTML=l(`No side events yet.`)+T;return}e.innerHTML=`<div id="side-list">${`
    ${x?`<div class="card note">
        <div class="card-body">Joining is not switched on yet. Run
        <strong>side_events_member_schema.sql</strong> in the Supabase SQL editor, then reload.</div>
      </div>`:``}
    ${i||x?``:`<div class="card note">
        <div class="card-body">Pick your name in the top right to join a side event.</div>
      </div>`}`}${_.map(e=>{let t=y.filter(t=>t.side_event_id===e.id),r=t.map(e=>C(e,b)),o=t.some(e=>w(e,i)),s=e.status===`Open`;return`
      <div class="card ${s?`accent`:``} ${a(`side_events`,e)}">
        <div class="card-title">${u(e.title)}</div>
        <div class="card-meta" style="margin:0 0 8px">
          <span class="pill">${u(e.kind)}</span>
          <span class="pill ${s?`green`:`grey`}">${u(e.status)}</span>
          · ${r.length} in
        </div>
        ${e.description?`<div class="card-body">${u(e.description)}</div>`:``}
        ${e.link?`<div style="margin-top:8px"><a href="${u(e.link)}" target="_blank" rel="noopener">Open bracket / pool →</a></div>`:``}
        ${r.length?`<div class="card-meta">Playing: ${u(r.join(`, `))}</div>`:``}
        ${s?`<div class="row-end">
          <button class="btn small ${o?`ghost`:``}" data-join="${e.id}" ${o?`disabled`:``}>
            ${o?`You're in`:`Count me in`}
          </button>
        </div>`:``}
        ${n(`side_events`,e)}
      </div>`}).join(``)}${T}</div>`,e.querySelector(`#side-list`).addEventListener(`click`,async t=>{let n=t.target.closest(`button[data-join]`);if(n){if(!i){f(`Pick your name in the top right to join`,!0);return}n.disabled=!0;try{await o(`side_event_signups`,{side_event_id:Number(n.dataset.join),member_id:Number(i.id)}),f(`You're in`),v(e,r)}catch(e){n.disabled=!1,f(E(e),!0)}}})}function E(e){if(e.code===`23505`)return`You already joined`;let t=e.message||`Could not join`;return/member_id|42703|schema cache/i.test(t)||e.code===`42703`?`Run side_events_member_schema.sql in Supabase to enable joining`:e.code===`42501`||/row-level security/i.test(t)?`Pick your name in the top right, then try again`:t}export{_ as render};