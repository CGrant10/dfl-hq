import{Br as e,F as t,I as n,Kt as r,L as i,N as a,Nn as o,On as s,R as c,Rr as l,Vr as u,Xr as d,Yr as f}from"../app-core-BJpwzk7h.js";var p=!1;async function m(){let e=await s().from(`votes`).select(`poll_id, member_id, username, answer`);return e.error?/member_id/.test(e.error.message||``)?(p=!0,s().from(`votes`).select(`poll_id, username, answer`)):e:(p=!1,e)}async function h(t){let n=r(),u=o(),[d,f,v]=await Promise.all([s().from(`polls`).select(`*`).order(`created_at`,{ascending:!1}),m(),s().from(`members`).select(`id, display_name, team_name`)]);if(d.error||f.error){t.innerHTML=e(d.error||f.error);return}let S=d.data||[],C=f.data||[],w=new Map((v.data||[]).map(e=>[String(e.id),e])),T=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`poll`),E=i(`polls`,S).filter(e=>!T||String(e.id)===T);if(T&&!E.length){t.innerHTML=`<header class="page-head"><h1>Polls</h1></header><section class="state" role="status">This poll is no longer available. <a class="linkbtn" href="#/polls">All polls →</a></section>`;return}let D=T?E:E.filter(e=>e.active),O=T?[]:E.filter(e=>!e.active),k=D.length?`
    ${O.length?`<h2 class="section-title">Open<span class="count">${D.length}</span></h2>`:``}
    ${D.map(e=>x(e,C,w,n,u)).join(``)}`:``,A=O.length?`
    <section class="poll-archive" data-collapse="polls-closed"
             data-collapse-default="folded"
             data-collapse-title="Closed polls"
             data-collapse-badge="${O.length}">
      ${O.map(e=>x(e,C,w,n,u)).join(``)}
    </section>`:``;t.innerHTML=`
    <div id="poll-list" class="polls-page">
      <header class="page-head">
        <h1>Polls</h1>${T?`<a class="linkbtn" href="#/polls">All polls →</a>`:``}
        ${a(`polls`,`Add poll`)}
      </header>
      ${p?`<div class="card note">
          <div class="card-body">Voting is not switched on yet. Run
          <strong>polls_schema.sql</strong> in the Supabase SQL editor, then reload.</div>
        </div>`:``}

      ${n||!S.length?``:`<div class="card note">
          <div class="card-body">Pick your name in the top right to vote.</div>
        </div>`}

      ${S.length?``:l(`No polls yet`,n?``:`Choose your profile to vote when a poll opens.`,n?``:`<button type="button" class="linkbtn" data-open-profile>Choose profile →</button>`)}

      ${k}
      ${A}
    </div>
  `;let j=t.querySelector(`#poll-list`);c(j,()=>h(t)),j.addEventListener(`click`,e=>{let r=e.target.closest(`button[data-answer]`),i=e.target.closest(`button[data-clear-poll]`),a=e.target.closest(`button[data-toggle-poll]`),o=e.target.closest(`button[data-reset-poll]`);if(r)return g(t,r,n);if(i)return _(t,i,n);if(a)return y(t,a);if(o)return b(t,o)})}async function g(e,t,n){if(!n){d(`Pick your name in the top right first`,!0);return}if(t.dataset.mine===`true`)return;t.disabled=!0;let{error:r}=await s().rpc(`cast_vote`,{p_poll_id:Number(t.dataset.poll),p_member_id:Number(n.id),p_answer:t.dataset.answer});if(r){t.disabled=!1,d(v(r),!0);return}d(t.dataset.had===`true`?`Vote changed`:`Vote counted`),h(e)}async function _(e,t,n){if(!n)return;t.disabled=!0;let{error:r}=await s().rpc(`clear_vote`,{p_poll_id:Number(t.dataset.clearPoll),p_member_id:Number(n.id)});if(r){t.disabled=!1,d(v(r),!0);return}d(`Vote removed`),h(e)}function v(e){let t=e.message||`Could not save your vote`;return/could not find the function|does not exist|schema cache/i.test(t)?`Run polls_schema.sql in Supabase to enable voting`:t}async function y(e,t){let n=t.dataset.active===`true`;t.disabled=!0;let{error:r}=await s().from(`polls`).update({active:!n}).eq(`id`,t.dataset.togglePoll);if(r){d(r.message,!0),t.disabled=!1;return}d(n?`Poll closed`:`Poll reopened`),h(e)}async function b(e,t){if(!confirm(`Delete every vote on this poll? This cannot be undone.`))return;t.disabled=!0;let{error:n}=await s().from(`votes`).delete().eq(`poll_id`,t.dataset.resetPoll);if(n){d(n.message,!0),t.disabled=!1;return}d(`Votes reset`),h(e)}function x(e,r,i,a,o){let s=f(e.options),c=r.filter(t=>t.poll_id===e.id),l=a?c.find(e=>w(e,a)):null;return`
    <article data-story-poll="${u(e.id)}" ${new URLSearchParams(location.hash.split(`?`)[1]||``).get(`poll`)===String(e.id)?`data-route-focus tabindex="-1"`:``} class="card poll ${e.active?`is-open`:``} ${n(`polls`,e)}">
      <header class="poll-head">
        <h3 class="poll-q">${u(e.question)}</h3>
        <div class="meta-row">
          <span class="pill ${e.active?`green`:`grey`}">${e.active?`Open`:`Closed`}</span>
          <span class="muted tiny">${c.length} vote${c.length===1?``:`s`}</span>
          ${l?`<span class="pill">You picked ${u(l.answer)}</span>`:``}
        </div>
      </header>

      ${S(e,s,c,i,l,!!a)}

      ${e.active?`<p class="poll-you">
             ${l?`Tap another option to change your vote.
                  <button class="linkbtn" data-clear-poll="${e.id}">Remove my vote</button>`:a?`Tap an option to vote.`:`Pick your name in the top right to vote.`}
           </p>`:`<p class="poll-you">This poll is closed. Results are final.</p>`}

      ${o?`
        <footer class="poll-admin">
          <span class="admin-tag">Admin</span>
          ${t(`polls`,e,{compact:!0})}
          <button class="btn ghost small" data-toggle-poll="${e.id}" data-active="${e.active}">
            ${e.active?`Close poll`:`Reopen`}
          </button>
          ${c.length?`<button class="btn ghost small" data-reset-poll="${e.id}">Reset votes</button>`:``}
        </footer>`:``}
    </article>`}function S(e,t,n,r,i,a){let o=n.length||1,s=[...new Set([...t,...n.map(e=>e.answer)])];return s.length?`<div class="results">${s.map(s=>{let c=n.filter(e=>e.answer===s),l=Math.round(c.length/o*100),d=i?.answer===s,f=!t.includes(s),p=e.active&&!f,m=`
      <div class="result-top">
        <span>${d?`<span class="you-dot" aria-hidden="true"></span>`:``}${u(s)}${f?` <span class="muted tiny">(removed)</span>`:``}</span>
        <span class="result-n">${c.length} · ${l}%</span>
      </div>`;return`
      <div class="result ${d?`mine`:``}">
        ${p?`<button class="result-pick" data-poll="${e.id}" data-answer="${u(s)}"
                     data-mine="${d}" data-had="${!!i}"
                     ${a?``:`disabled`}
                     aria-pressed="${d}">${m}</button>`:m}
        <div class="bar"><span style="width:${l}%"></span></div>
        ${c.length?`<div class="voters">${c.map(e=>`<span class="voter ${i&&e===i?`is-you`:``}">${u(C(e,r))}</span>`).join(``)}</div>`:`<div class="voters"><span class="muted tiny">nobody yet</span></div>`}
      </div>`}).join(``)}</div>`:`<p class="muted tiny">This poll has no options yet.</p>`}function C(e,t){return(e.member_id==null?null:t.get(String(e.member_id)))?.display_name||e.username||`Someone`}function w(e,t){return e.member_id==null?String(e.username||``).trim().toLowerCase()===String(t.display_name||``).trim().toLowerCase():String(e.member_id)===String(t.id)}export{h as render};