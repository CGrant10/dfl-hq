import{Br as e,F as t,I as n,Jr as r,Kt as i,L as a,Lr as o,N as s,Nn as c,On as l,R as u,Yr as d,zr as f}from"../app-core-DuB-4V_J.js";var p=!1;async function m(){let e=await l().from(`votes`).select(`poll_id, member_id, username, answer`);return e.error?/member_id/.test(e.error.message||``)?(p=!0,l().from(`votes`).select(`poll_id, username, answer`)):e:(p=!1,e)}async function h(e){let t=i(),n=c(),[r,d,v]=await Promise.all([l().from(`polls`).select(`*`).order(`created_at`,{ascending:!1}),m(),l().from(`members`).select(`id, display_name, team_name`)]);if(r.error||d.error){e.innerHTML=f(r.error||d.error);return}let S=r.data||[],C=d.data||[],w=new Map((v.data||[]).map(e=>[String(e.id),e])),T=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`poll`),E=a(`polls`,S).filter(e=>!T||String(e.id)===T);if(T&&!E.length){e.innerHTML=`<header class="page-head"><h1>Polls</h1></header><section class="state" role="status">This poll is no longer available. <a class="linkbtn" href="#/polls">All polls →</a></section>`;return}let D=T?E:E.filter(e=>e.active),O=T?[]:E.filter(e=>!e.active),k=D.length?`
    ${O.length?`<h2 class="section-title">Open<span class="count">${D.length}</span></h2>`:``}
    ${D.map(e=>x(e,C,w,t,n)).join(``)}`:``,A=O.length?`
    <section class="poll-archive" data-collapse="polls-closed"
             data-collapse-default="folded"
             data-collapse-title="Closed polls"
             data-collapse-badge="${O.length}">
      ${O.map(e=>x(e,C,w,t,n)).join(``)}
    </section>`:``;e.innerHTML=`
    <div id="poll-list" class="polls-page">
      <header class="page-head">
        <h1>Polls</h1>${T?`<a class="linkbtn" href="#/polls">All polls →</a>`:``}
        ${s(`polls`,`Add poll`)}
      </header>
      ${p?`<div class="card note">
          <div class="card-body">Voting is not switched on yet. Run
          <strong>polls_schema.sql</strong> in the Supabase SQL editor, then reload.</div>
        </div>`:``}

      ${t||!S.length?``:`<div class="card note">
          <div class="card-body">Pick your name in the top right to vote.</div>
        </div>`}

      ${S.length?``:o(`No polls yet`,t?``:`Choose your profile to vote when a poll opens.`,t?``:`<button type="button" class="linkbtn" data-open-profile>Choose profile →</button>`)}

      ${k}
      ${A}
    </div>
  `;let j=e.querySelector(`#poll-list`);u(j,()=>h(e)),j.addEventListener(`click`,n=>{let r=n.target.closest(`button[data-answer]`),i=n.target.closest(`button[data-clear-poll]`),a=n.target.closest(`button[data-toggle-poll]`),o=n.target.closest(`button[data-reset-poll]`);if(r)return g(e,r,t);if(i)return _(e,i,t);if(a)return y(e,a);if(o)return b(e,o)})}async function g(e,t,n){if(!n){d(`Pick your name in the top right first`,!0);return}if(t.dataset.mine===`true`)return;t.disabled=!0;let{error:r}=await l().rpc(`cast_vote`,{p_poll_id:Number(t.dataset.poll),p_member_id:Number(n.id),p_answer:t.dataset.answer});if(r){t.disabled=!1,d(v(r),!0);return}d(t.dataset.had===`true`?`Vote changed`:`Vote counted`),h(e)}async function _(e,t,n){if(!n)return;t.disabled=!0;let{error:r}=await l().rpc(`clear_vote`,{p_poll_id:Number(t.dataset.clearPoll),p_member_id:Number(n.id)});if(r){t.disabled=!1,d(v(r),!0);return}d(`Vote removed`),h(e)}function v(e){let t=e.message||`Could not save your vote`;return/could not find the function|does not exist|schema cache/i.test(t)?`Run polls_schema.sql in Supabase to enable voting`:t}async function y(e,t){let n=t.dataset.active===`true`;t.disabled=!0;let{error:r}=await l().from(`polls`).update({active:!n}).eq(`id`,t.dataset.togglePoll);if(r){d(r.message,!0),t.disabled=!1;return}d(n?`Poll closed`:`Poll reopened`),h(e)}async function b(e,t){if(!confirm(`Delete every vote on this poll? This cannot be undone.`))return;t.disabled=!0;let{error:n}=await l().from(`votes`).delete().eq(`poll_id`,t.dataset.resetPoll);if(n){d(n.message,!0),t.disabled=!1;return}d(`Votes reset`),h(e)}function x(i,a,o,s,c){let l=r(i.options),u=a.filter(e=>e.poll_id===i.id),d=s?u.find(e=>w(e,s)):null;return`
    <article data-story-poll="${e(i.id)}" ${new URLSearchParams(location.hash.split(`?`)[1]||``).get(`poll`)===String(i.id)?`data-route-focus tabindex="-1"`:``} class="card poll ${i.active?`is-open`:``} ${n(`polls`,i)}">
      <header class="poll-head">
        <h3 class="poll-q">${e(i.question)}</h3>
        <div class="meta-row">
          <span class="pill ${i.active?`green`:`grey`}">${i.active?`Open`:`Closed`}</span>
          <span class="muted tiny">${u.length} vote${u.length===1?``:`s`}</span>
          ${d?`<span class="pill">You picked ${e(d.answer)}</span>`:``}
        </div>
      </header>

      ${S(i,l,u,o,d,!!s)}

      ${i.active?`<p class="poll-you">
             ${d?`Tap another option to change your vote.
                  <button class="linkbtn" data-clear-poll="${i.id}">Remove my vote</button>`:s?`Tap an option to vote.`:`Pick your name in the top right to vote.`}
           </p>`:`<p class="poll-you">This poll is closed. Results are final.</p>`}

      ${c?`
        <footer class="poll-admin">
          <span class="admin-tag">Admin</span>
          ${t(`polls`,i,{compact:!0})}
          <button class="btn ghost small" data-toggle-poll="${i.id}" data-active="${i.active}">
            ${i.active?`Close poll`:`Reopen`}
          </button>
          ${u.length?`<button class="btn ghost small" data-reset-poll="${i.id}">Reset votes</button>`:``}
        </footer>`:``}
    </article>`}function S(t,n,r,i,a,o){let s=r.length||1,c=[...new Set([...n,...r.map(e=>e.answer)])];return c.length?`<div class="results">${c.map(c=>{let l=r.filter(e=>e.answer===c),u=Math.round(l.length/s*100),d=a?.answer===c,f=!n.includes(c),p=t.active&&!f,m=`
      <div class="result-top">
        <span>${d?`<span class="you-dot" aria-hidden="true"></span>`:``}${e(c)}${f?` <span class="muted tiny">(removed)</span>`:``}</span>
        <span class="result-n">${l.length} · ${u}%</span>
      </div>`;return`
      <div class="result ${d?`mine`:``}">
        ${p?`<button class="result-pick" data-poll="${t.id}" data-answer="${e(c)}"
                     data-mine="${d}" data-had="${!!a}"
                     ${o?``:`disabled`}
                     aria-pressed="${d}">${m}</button>`:m}
        <div class="bar"><span style="width:${u}%"></span></div>
        ${l.length?`<div class="voters">${l.map(t=>`<span class="voter ${a&&t===a?`is-you`:``}">${e(C(t,i))}</span>`).join(``)}</div>`:`<div class="voters"><span class="muted tiny">nobody yet</span></div>`}
      </div>`}).join(``)}</div>`:`<p class="muted tiny">This poll has no options yet.</p>`}function C(e,t){return(e.member_id==null?null:t.get(String(e.member_id)))?.display_name||e.username||`Someone`}function w(e,t){return e.member_id==null?String(e.username||``).trim().toLowerCase()===String(t.display_name||``).trim().toLowerCase():String(e.member_id)===String(t.id)}export{h as render};