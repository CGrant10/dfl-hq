import{Br as e,F as t,Gt as n,Hr as r,I as i,Ir as a,Kr as o,L as s,Lr as c,N as l,P as u,Pr as d,R as f,Un as p,Wr as m,qn as h}from"../app-core-YRHd5pFP.js";var g=`events`;async function _(e){new URLSearchParams(location.hash.split(`?`)[1]||``).has(`event`)&&(g=`events`),e.innerHTML=`
    <header class="utility-head"><small>LEAGUE SCHEDULE</small><h1>Calendar</h1></header>
    <div class="tabs" id="cal-tabs">
      <button data-tab="events" class="${g===`events`?`on`:``}">Events</button>
      <button data-tab="side"   class="${g===`side`?`on`:``}">Side Events</button>
    </div>
    <div id="cal-body"></div>
  `;let t=e.querySelector(`#cal-body`);f(t,()=>v(t,e)),e.querySelector(`#cal-tabs`).addEventListener(`click`,n=>{let r=n.target.closest(`button[data-tab]`);r&&(g=r.dataset.tab,e.querySelectorAll(`#cal-tabs button`).forEach(e=>e.classList.toggle(`on`,e.dataset.tab===g)),v(t,e))}),await v(t,e)}async function v(e,t){if(navigator.onLine===!1){e.innerHTML=a(Error(`Offline`));return}e.innerHTML=r();try{g===`events`?await y(e):await T(e,t)}catch(t){e.innerHTML=a(t)}}async function y(e){let{data:t,error:n}=await p().from(`events`).select(`*`).order(`event_date`,{ascending:!0});if(n)throw n;let r=new Date().toISOString().slice(0,10),i=s(`events`,t),a=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`event`);if(a&&!i.some(e=>String(e.id)===a)){e.innerHTML=`<section class="state" role="status">This event is no longer available. <a class="linkbtn" href="#/calendar">All events →</a></section>`;return}let o=i.filter(e=>e.event_date>=r),c=i.filter(e=>e.event_date<r).reverse();e.innerHTML=`
    ${o.length?`<div class="card schedule">${o.map((e,t)=>b(e,!0,t===0)).join(``)}</div>`:d(`Nothing scheduled`)}
    ${u()?`<div class="row-end">${l(`events`,`Add event`)}</div>`:``}
    ${c.length?`
      <h2 class="section-title">Past<span class="count">${c.length}</span></h2>
      <div class="card schedule is-past">${c.map(e=>b(e,!1,!1)).join(``)}</div>`:``}
  `}function b(n,r,a=!1){let o=new Date(String(n.event_date).length===10?n.event_date+`T12:00:00`:n.event_date),s=isNaN(o)?``:o.toLocaleDateString(void 0,{month:`short`}),l=isNaN(o)?`?`:o.getDate();return`
    <div data-story-event="${c(n.id)}" ${new URLSearchParams(location.hash.split(`?`)[1]||``).get(`event`)===String(n.id)?`data-route-focus tabindex="-1"`:``} class="evrow ${a?`next`:``} ${i(`events`,n)}">
      <div class="evdate" aria-hidden="true">
        <span class="evmon">${c(s)}</span>
        <span class="evday">${c(l)}</span>
      </div>
      <div class="evbody">
        <div class="evtop">
          ${a?`<span class="ev-next-tag">Next</span>`:``}
          <span class="evtitle">${c(n.title)}</span>
          <span class="pill ${r?`green`:`grey`}">${c(m(n.event_date))}</span>
        </div>
        <div class="evwhen">${c(e(n.event_date,n.event_time))}</div>
        ${n.description?`<div class="evnote">${c(n.description)}</div>`:``}
        ${t(`events`,n,{compact:!0})}
      </div>
    </div>`}var x=!1;async function S(){let e=await p().from(`side_event_signups`).select(`side_event_id, member_id, username`);return e.error?/member_id/.test(e.error.message||``)?(x=!0,p().from(`side_event_signups`).select(`side_event_id, username`)):e:(x=!1,e)}function C(e,t){return(e.member_id==null?null:t.get(String(e.member_id)))?.display_name||e.username||`Someone`}function w(e,t){return t?e.member_id==null?String(e.username||``).trim().toLowerCase()===String(t.display_name||``).trim().toLowerCase():String(e.member_id)===String(t.id):!1}async function T(e,r){let a=n(),[f,m,g]=await Promise.all([p().from(`side_events`).select(`*`).order(`created_at`,{ascending:!1}),S(),p().from(`members`).select(`id, display_name`)]);if(f.error||m.error)throw f.error||m.error;let _=s(`side_events`,f.data||[]),y=m.data||[],b=new Map((g.data||[]).map(e=>[String(e.id),e])),T=u()?`<div class="row-end">${l(`side_events`,`Add side event`)}</div>`:``;if(!_.length){e.innerHTML=d(`No side events yet.`)+T;return}e.innerHTML=`<div id="side-list">${`
    ${x?`<div class="card note">
        <div class="card-body">Joining is not switched on yet. Run
        <strong>side_events_member_schema.sql</strong> in the Supabase SQL editor, then reload.</div>
      </div>`:``}
    ${a||x?``:`<div class="card note">
        <div class="card-body">Pick your name in the top right to join a side event.</div>
      </div>`}`}${_.map(e=>{let n=y.filter(t=>t.side_event_id===e.id),r=n.map(e=>C(e,b)),o=n.some(e=>w(e,a)),s=e.status===`Open`;return`
      <div class="card ${s?`accent`:``} ${i(`side_events`,e)}">
        <div class="card-title">${c(e.title)}</div>
        <div class="card-meta" style="margin:0 0 8px">
          <span class="pill">${c(e.kind)}</span>
          <span class="pill ${s?`green`:`grey`}">${c(e.status)}</span>
          · ${r.length} in
        </div>
        ${e.description?`<div class="card-body">${c(e.description)}</div>`:``}
        ${e.link?`<div style="margin-top:8px"><a href="${c(e.link)}" target="_blank" rel="noopener">Open bracket / pool →</a></div>`:``}
        ${r.length?`<div class="card-meta">Playing: ${c(r.join(`, `))}</div>`:``}
        ${s?`<div class="row-end">
          <button class="btn small ${o?`ghost`:``}" data-join="${e.id}" ${o?`disabled`:``}>
            ${o?`You're in`:`Count me in`}
          </button>
        </div>`:``}
        ${t(`side_events`,e)}
      </div>`}).join(``)}${T}</div>`,e.querySelector(`#side-list`).addEventListener(`click`,async t=>{let n=t.target.closest(`button[data-join]`);if(n){if(!a){o(`Pick your name in the top right to join`,!0);return}n.disabled=!0;try{await h(`side_event_signups`,{side_event_id:Number(n.dataset.join),member_id:Number(a.id)}),o(`You're in`),v(e,r)}catch(e){n.disabled=!1,o(E(e),!0)}}})}function E(e){if(e.code===`23505`)return`You already joined`;let t=e.message||`Could not join`;return/member_id|42703|schema cache/i.test(t)||e.code===`42703`?`Run side_events_member_schema.sql in Supabase to enable joining`:e.code===`42501`||/row-level security/i.test(t)?`Pick your name in the top right, then try again`:t}export{_ as render};