import{Br as e,F as t,I as n,Jr as r,Kr as i,Kt as a,L as o,Mn as s,N as c,On as l,P as u,R as d,Rr as f,Vr as p,Wr as m,Xr as h}from"../app-core-BJpwzk7h.js";var g=`events`;async function _(e){new URLSearchParams(location.hash.split(`?`)[1]||``).has(`event`)&&(g=`events`),e.innerHTML=`
    <header class="utility-head"><small>LEAGUE SCHEDULE</small><h1>Calendar</h1></header>
    <div class="tabs" id="cal-tabs">
      <button data-tab="events" class="${g===`events`?`on`:``}">Events</button>
      <button data-tab="side"   class="${g===`side`?`on`:``}">Side Events</button>
    </div>
    <div id="cal-body"></div>
  `;let t=e.querySelector(`#cal-body`);d(t,()=>v(t,e)),e.querySelector(`#cal-tabs`).addEventListener(`click`,n=>{let r=n.target.closest(`button[data-tab]`);r&&(g=r.dataset.tab,e.querySelectorAll(`#cal-tabs button`).forEach(e=>e.classList.toggle(`on`,e.dataset.tab===g)),v(t,e))}),await v(t,e)}async function v(t,n){if(navigator.onLine===!1){t.innerHTML=e(Error(`Offline`));return}t.innerHTML=i();try{g===`events`?await y(t):await T(t,n)}catch(n){t.innerHTML=e(n)}}async function y(e){let{data:t,error:n}=await l().from(`events`).select(`*`).order(`event_date`,{ascending:!0});if(n)throw n;let r=new Date().toISOString().slice(0,10),i=o(`events`,t),a=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`event`);if(a&&!i.some(e=>String(e.id)===a)){e.innerHTML=`<section class="state" role="status">This event is no longer available. <a class="linkbtn" href="#/calendar">All events →</a></section>`;return}let s=i.filter(e=>e.event_date>=r),d=i.filter(e=>e.event_date<r).reverse();e.innerHTML=`
    ${s.length?`<div class="card schedule">${s.map((e,t)=>b(e,!0,t===0)).join(``)}</div>`:f(`Nothing scheduled`)}
    ${u()?`<div class="row-end">${c(`events`,`Add event`)}</div>`:``}
    ${d.length?`
      <h2 class="section-title">Past<span class="count">${d.length}</span></h2>
      <div class="card schedule is-past">${d.map(e=>b(e,!1,!1)).join(``)}</div>`:``}
  `}function b(e,i,a=!1){let o=new Date(String(e.event_date).length===10?e.event_date+`T12:00:00`:e.event_date),s=isNaN(o)?``:o.toLocaleDateString(void 0,{month:`short`}),c=isNaN(o)?`?`:o.getDate();return`
    <div data-story-event="${p(e.id)}" ${new URLSearchParams(location.hash.split(`?`)[1]||``).get(`event`)===String(e.id)?`data-route-focus tabindex="-1"`:``} class="evrow ${a?`next`:``} ${n(`events`,e)}">
      <div class="evdate" aria-hidden="true">
        <span class="evmon">${p(s)}</span>
        <span class="evday">${p(c)}</span>
      </div>
      <div class="evbody">
        <div class="evtop">
          ${a?`<span class="ev-next-tag">Next</span>`:``}
          <span class="evtitle">${p(e.title)}</span>
          <span class="pill ${i?`green`:`grey`}">${p(r(e.event_date))}</span>
        </div>
        <div class="evwhen">${p(m(e.event_date,e.event_time))}</div>
        ${e.description?`<div class="evnote">${p(e.description)}</div>`:``}
        ${t(`events`,e,{compact:!0})}
      </div>
    </div>`}var x=!1;async function S(){let e=await l().from(`side_event_signups`).select(`side_event_id, member_id, username`);return e.error?/member_id/.test(e.error.message||``)?(x=!0,l().from(`side_event_signups`).select(`side_event_id, username`)):e:(x=!1,e)}function C(e,t){return(e.member_id==null?null:t.get(String(e.member_id)))?.display_name||e.username||`Someone`}function w(e,t){return t?e.member_id==null?String(e.username||``).trim().toLowerCase()===String(t.display_name||``).trim().toLowerCase():String(e.member_id)===String(t.id):!1}async function T(e,r){let i=a(),[d,m,g]=await Promise.all([l().from(`side_events`).select(`*`).order(`created_at`,{ascending:!1}),S(),l().from(`members`).select(`id, display_name`)]);if(d.error||m.error)throw d.error||m.error;let _=o(`side_events`,d.data||[]),y=m.data||[],b=new Map((g.data||[]).map(e=>[String(e.id),e])),T=u()?`<div class="row-end">${c(`side_events`,`Add side event`)}</div>`:``;if(!_.length){e.innerHTML=f(`No side events yet.`)+T;return}e.innerHTML=`<div id="side-list">${`
    ${x?`<div class="card note">
        <div class="card-body">Joining is not switched on yet. Run
        <strong>side_events_member_schema.sql</strong> in the Supabase SQL editor, then reload.</div>
      </div>`:``}
    ${i||x?``:`<div class="card note">
        <div class="card-body">Pick your name in the top right to join a side event.</div>
      </div>`}`}${_.map(e=>{let r=y.filter(t=>t.side_event_id===e.id),a=r.map(e=>C(e,b)),o=r.some(e=>w(e,i)),s=e.status===`Open`;return`
      <div class="card ${s?`accent`:``} ${n(`side_events`,e)}">
        <div class="card-title">${p(e.title)}</div>
        <div class="card-meta" style="margin:0 0 8px">
          <span class="pill">${p(e.kind)}</span>
          <span class="pill ${s?`green`:`grey`}">${p(e.status)}</span>
          · ${a.length} in
        </div>
        ${e.description?`<div class="card-body">${p(e.description)}</div>`:``}
        ${e.link?`<div style="margin-top:8px"><a href="${p(e.link)}" target="_blank" rel="noopener">Open bracket / pool →</a></div>`:``}
        ${a.length?`<div class="card-meta">Playing: ${p(a.join(`, `))}</div>`:``}
        ${s?`<div class="row-end">
          <button class="btn small ${o?`ghost`:``}" data-join="${e.id}" ${o?`disabled`:``}>
            ${o?`You're in`:`Count me in`}
          </button>
        </div>`:``}
        ${t(`side_events`,e)}
      </div>`}).join(``)}${T}</div>`,e.querySelector(`#side-list`).addEventListener(`click`,async t=>{let n=t.target.closest(`button[data-join]`);if(n){if(!i){h(`Pick your name in the top right to join`,!0);return}n.disabled=!0;try{await s(`side_event_signups`,{side_event_id:Number(n.dataset.join),member_id:Number(i.id)}),h(`You're in`),v(e,r)}catch(e){n.disabled=!1,h(E(e),!0)}}})}function E(e){if(e.code===`23505`)return`You already joined`;let t=e.message||`Could not join`;return/member_id|42703|schema cache/i.test(t)||e.code===`42703`?`Run side_events_member_schema.sql in Supabase to enable joining`:e.code===`42501`||/row-level security/i.test(t)?`Pick your name in the top right, then try again`:t}export{_ as render};