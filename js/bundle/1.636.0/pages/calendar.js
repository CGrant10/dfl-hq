import{Br as e,F as t,Gr as n,I as r,Kt as i,L as a,Lr as o,Mn as s,N as c,On as l,P as u,R as d,Ur as f,Yr as p,qr as m,zr as h}from"../app-core-Bb890K6D.js";var g=`events`;async function _(e){new URLSearchParams(location.hash.split(`?`)[1]||``).has(`event`)&&(g=`events`),e.innerHTML=`
    <header class="utility-head"><small>LEAGUE SCHEDULE</small><h1>Calendar</h1></header>
    <div class="tabs" id="cal-tabs">
      <button data-tab="events" class="${g===`events`?`on`:``}">Events</button>
      <button data-tab="side"   class="${g===`side`?`on`:``}">Side Events</button>
    </div>
    <div id="cal-body"></div>
  `;let t=e.querySelector(`#cal-body`);d(t,()=>v(t,e)),e.querySelector(`#cal-tabs`).addEventListener(`click`,n=>{let r=n.target.closest(`button[data-tab]`);r&&(g=r.dataset.tab,e.querySelectorAll(`#cal-tabs button`).forEach(e=>e.classList.toggle(`on`,e.dataset.tab===g)),v(t,e))}),await v(t,e)}async function v(e,t){if(navigator.onLine===!1){e.innerHTML=h(Error(`Offline`));return}e.innerHTML=n();try{g===`events`?await y(e):await T(e,t)}catch(t){e.innerHTML=h(t)}}async function y(e){let{data:t,error:n}=await l().from(`events`).select(`*`).order(`event_date`,{ascending:!0});if(n)throw n;let r=new Date().toISOString().slice(0,10),i=a(`events`,t),s=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`event`);if(s&&!i.some(e=>String(e.id)===s)){e.innerHTML=`<section class="state" role="status">This event is no longer available. <a class="linkbtn" href="#/calendar">All events →</a></section>`;return}let d=i.filter(e=>e.event_date>=r),f=i.filter(e=>e.event_date<r).reverse();e.innerHTML=`
    ${d.length?`<div class="card schedule">${d.map((e,t)=>b(e,!0,t===0)).join(``)}</div>`:o(`Nothing scheduled`)}
    ${u()?`<div class="row-end">${c(`events`,`Add event`)}</div>`:``}
    ${f.length?`
      <h2 class="section-title">Past<span class="count">${f.length}</span></h2>
      <div class="card schedule is-past">${f.map(e=>b(e,!1,!1)).join(``)}</div>`:``}
  `}function b(n,i,a=!1){let o=new Date(String(n.event_date).length===10?n.event_date+`T12:00:00`:n.event_date),s=isNaN(o)?``:o.toLocaleDateString(void 0,{month:`short`}),c=isNaN(o)?`?`:o.getDate();return`
    <div data-story-event="${e(n.id)}" ${new URLSearchParams(location.hash.split(`?`)[1]||``).get(`event`)===String(n.id)?`data-route-focus tabindex="-1"`:``} class="evrow ${a?`next`:``} ${r(`events`,n)}">
      <div class="evdate" aria-hidden="true">
        <span class="evmon">${e(s)}</span>
        <span class="evday">${e(c)}</span>
      </div>
      <div class="evbody">
        <div class="evtop">
          ${a?`<span class="ev-next-tag">Next</span>`:``}
          <span class="evtitle">${e(n.title)}</span>
          <span class="pill ${i?`green`:`grey`}">${e(m(n.event_date))}</span>
        </div>
        <div class="evwhen">${e(f(n.event_date,n.event_time))}</div>
        ${n.description?`<div class="evnote">${e(n.description)}</div>`:``}
        ${t(`events`,n,{compact:!0})}
      </div>
    </div>`}var x=!1;async function S(){let e=await l().from(`side_event_signups`).select(`side_event_id, member_id, username`);return e.error?/member_id/.test(e.error.message||``)?(x=!0,l().from(`side_event_signups`).select(`side_event_id, username`)):e:(x=!1,e)}function C(e,t){return(e.member_id==null?null:t.get(String(e.member_id)))?.display_name||e.username||`Someone`}function w(e,t){return t?e.member_id==null?String(e.username||``).trim().toLowerCase()===String(t.display_name||``).trim().toLowerCase():String(e.member_id)===String(t.id):!1}async function T(n,d){let f=i(),[m,h,g]=await Promise.all([l().from(`side_events`).select(`*`).order(`created_at`,{ascending:!1}),S(),l().from(`members`).select(`id, display_name`)]);if(m.error||h.error)throw m.error||h.error;let _=a(`side_events`,m.data||[]),y=h.data||[],b=new Map((g.data||[]).map(e=>[String(e.id),e])),T=u()?`<div class="row-end">${c(`side_events`,`Add side event`)}</div>`:``;if(!_.length){n.innerHTML=o(`No side events yet.`)+T;return}n.innerHTML=`<div id="side-list">${`
    ${x?`<div class="card note">
        <div class="card-body">Joining is not switched on yet. Run
        <strong>side_events_member_schema.sql</strong> in the Supabase SQL editor, then reload.</div>
      </div>`:``}
    ${f||x?``:`<div class="card note">
        <div class="card-body">Pick your name in the top right to join a side event.</div>
      </div>`}`}${_.map(n=>{let i=y.filter(e=>e.side_event_id===n.id),a=i.map(e=>C(e,b)),o=i.some(e=>w(e,f)),s=n.status===`Open`;return`
      <div class="card ${s?`accent`:``} ${r(`side_events`,n)}">
        <div class="card-title">${e(n.title)}</div>
        <div class="card-meta" style="margin:0 0 8px">
          <span class="pill">${e(n.kind)}</span>
          <span class="pill ${s?`green`:`grey`}">${e(n.status)}</span>
          · ${a.length} in
        </div>
        ${n.description?`<div class="card-body">${e(n.description)}</div>`:``}
        ${n.link?`<div style="margin-top:8px"><a href="${e(n.link)}" target="_blank" rel="noopener">Open bracket / pool →</a></div>`:``}
        ${a.length?`<div class="card-meta">Playing: ${e(a.join(`, `))}</div>`:``}
        ${s?`<div class="row-end">
          <button class="btn small ${o?`ghost`:``}" data-join="${n.id}" ${o?`disabled`:``}>
            ${o?`You're in`:`Count me in`}
          </button>
        </div>`:``}
        ${t(`side_events`,n)}
      </div>`}).join(``)}${T}</div>`,n.querySelector(`#side-list`).addEventListener(`click`,async e=>{let t=e.target.closest(`button[data-join]`);if(t){if(!f){p(`Pick your name in the top right to join`,!0);return}t.disabled=!0;try{await s(`side_event_signups`,{side_event_id:Number(t.dataset.join),member_id:Number(f.id)}),p(`You're in`),v(n,d)}catch(e){t.disabled=!1,p(E(e),!0)}}})}function E(e){if(e.code===`23505`)return`You already joined`;let t=e.message||`Could not join`;return/member_id|42703|schema cache/i.test(t)||e.code===`42703`?`Run side_events_member_schema.sql in Supabase to enable joining`:e.code===`42501`||/row-level security/i.test(t)?`Pick your name in the top right, then try again`:t}export{_ as render};