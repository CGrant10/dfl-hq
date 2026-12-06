import{Dn as e,F as t,Gt as n,Hr as r,I as i,Ir as a,Jr as o,Kr as s,L as c,N as l,P as u,R as d,Rr as f,Wr as p,jn as m,zr as h}from"../app-core-nuB3n0-U.js";var g=`events`;async function _(e){new URLSearchParams(location.hash.split(`?`)[1]||``).has(`event`)&&(g=`events`),e.innerHTML=`
    <header class="utility-head"><small>LEAGUE SCHEDULE</small><h1>Calendar</h1></header>
    <div class="tabs" id="cal-tabs">
      <button data-tab="events" class="${g===`events`?`on`:``}">Events</button>
      <button data-tab="side"   class="${g===`side`?`on`:``}">Side Events</button>
    </div>
    <div id="cal-body"></div>
  `;let t=e.querySelector(`#cal-body`);d(t,()=>v(t,e)),e.querySelector(`#cal-tabs`).addEventListener(`click`,n=>{let r=n.target.closest(`button[data-tab]`);r&&(g=r.dataset.tab,e.querySelectorAll(`#cal-tabs button`).forEach(e=>e.classList.toggle(`on`,e.dataset.tab===g)),v(t,e))}),await v(t,e)}async function v(e,t){if(navigator.onLine===!1){e.innerHTML=f(Error(`Offline`));return}e.innerHTML=p();try{g===`events`?await y(e):await T(e,t)}catch(t){e.innerHTML=f(t)}}async function y(t){let{data:n,error:r}=await e().from(`events`).select(`*`).order(`event_date`,{ascending:!0});if(r)throw r;let i=new Date().toISOString().slice(0,10),o=c(`events`,n),s=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`event`);if(s&&!o.some(e=>String(e.id)===s)){t.innerHTML=`<section class="state" role="status">This event is no longer available. <a class="linkbtn" href="#/calendar">All events →</a></section>`;return}let d=o.filter(e=>e.event_date>=i),f=o.filter(e=>e.event_date<i).reverse();t.innerHTML=`
    ${d.length?`<div class="card schedule">${d.map((e,t)=>b(e,!0,t===0)).join(``)}</div>`:a(`Nothing scheduled`)}
    ${u()?`<div class="row-end">${l(`events`,`Add event`)}</div>`:``}
    ${f.length?`
      <h2 class="section-title">Past<span class="count">${f.length}</span></h2>
      <div class="card schedule is-past">${f.map(e=>b(e,!1,!1)).join(``)}</div>`:``}
  `}function b(e,n,a=!1){let o=new Date(String(e.event_date).length===10?e.event_date+`T12:00:00`:e.event_date),c=isNaN(o)?``:o.toLocaleDateString(void 0,{month:`short`}),l=isNaN(o)?`?`:o.getDate();return`
    <div data-story-event="${h(e.id)}" ${new URLSearchParams(location.hash.split(`?`)[1]||``).get(`event`)===String(e.id)?`data-route-focus tabindex="-1"`:``} class="evrow ${a?`next`:``} ${i(`events`,e)}">
      <div class="evdate" aria-hidden="true">
        <span class="evmon">${h(c)}</span>
        <span class="evday">${h(l)}</span>
      </div>
      <div class="evbody">
        <div class="evtop">
          ${a?`<span class="ev-next-tag">Next</span>`:``}
          <span class="evtitle">${h(e.title)}</span>
          <span class="pill ${n?`green`:`grey`}">${h(s(e.event_date))}</span>
        </div>
        <div class="evwhen">${h(r(e.event_date,e.event_time))}</div>
        ${e.description?`<div class="evnote">${h(e.description)}</div>`:``}
        ${t(`events`,e,{compact:!0})}
      </div>
    </div>`}var x=!1;async function S(){let t=await e().from(`side_event_signups`).select(`side_event_id, member_id, username`);return t.error?/member_id/.test(t.error.message||``)?(x=!0,e().from(`side_event_signups`).select(`side_event_id, username`)):t:(x=!1,t)}function C(e,t){return(e.member_id==null?null:t.get(String(e.member_id)))?.display_name||e.username||`Someone`}function w(e,t){return t?e.member_id==null?String(e.username||``).trim().toLowerCase()===String(t.display_name||``).trim().toLowerCase():String(e.member_id)===String(t.id):!1}async function T(r,s){let d=n(),[f,p,g]=await Promise.all([e().from(`side_events`).select(`*`).order(`created_at`,{ascending:!1}),S(),e().from(`members`).select(`id, display_name`)]);if(f.error||p.error)throw f.error||p.error;let _=c(`side_events`,f.data||[]),y=p.data||[],b=new Map((g.data||[]).map(e=>[String(e.id),e])),T=u()?`<div class="row-end">${l(`side_events`,`Add side event`)}</div>`:``;if(!_.length){r.innerHTML=a(`No side events yet.`)+T;return}r.innerHTML=`<div id="side-list">${`
    ${x?`<div class="card note">
        <div class="card-body">Joining is not switched on yet. Run
        <strong>side_events_member_schema.sql</strong> in the Supabase SQL editor, then reload.</div>
      </div>`:``}
    ${d||x?``:`<div class="card note">
        <div class="card-body">Pick your name in the top right to join a side event.</div>
      </div>`}`}${_.map(e=>{let n=y.filter(t=>t.side_event_id===e.id),r=n.map(e=>C(e,b)),a=n.some(e=>w(e,d)),o=e.status===`Open`;return`
      <div class="card ${o?`accent`:``} ${i(`side_events`,e)}">
        <div class="card-title">${h(e.title)}</div>
        <div class="card-meta" style="margin:0 0 8px">
          <span class="pill">${h(e.kind)}</span>
          <span class="pill ${o?`green`:`grey`}">${h(e.status)}</span>
          · ${r.length} in
        </div>
        ${e.description?`<div class="card-body">${h(e.description)}</div>`:``}
        ${e.link?`<div style="margin-top:8px"><a href="${h(e.link)}" target="_blank" rel="noopener">Open bracket / pool →</a></div>`:``}
        ${r.length?`<div class="card-meta">Playing: ${h(r.join(`, `))}</div>`:``}
        ${o?`<div class="row-end">
          <button class="btn small ${a?`ghost`:``}" data-join="${e.id}" ${a?`disabled`:``}>
            ${a?`You're in`:`Count me in`}
          </button>
        </div>`:``}
        ${t(`side_events`,e)}
      </div>`}).join(``)}${T}</div>`,r.querySelector(`#side-list`).addEventListener(`click`,async e=>{let t=e.target.closest(`button[data-join]`);if(t){if(!d){o(`Pick your name in the top right to join`,!0);return}t.disabled=!0;try{await m(`side_event_signups`,{side_event_id:Number(t.dataset.join),member_id:Number(d.id)}),o(`You're in`),v(r,s)}catch(e){t.disabled=!1,o(E(e),!0)}}})}function E(e){if(e.code===`23505`)return`You already joined`;let t=e.message||`Could not join`;return/member_id|42703|schema cache/i.test(t)||e.code===`42703`?`Run side_events_member_schema.sql in Supabase to enable joining`:e.code===`42501`||/row-level security/i.test(t)?`Pick your name in the top right, then try again`:t}export{_ as render};