import{Dn as e,F as t,Gt as n,I as r,Ir as i,Jr as a,L as o,Mn as s,N as c,R as l,Rr as u,qr as d,zr as f}from"../app-core-B-dJz5xa.js";var p=!1;async function m(){let t=await e().from(`votes`).select(`poll_id, member_id, username, answer`);return t.error?/member_id/.test(t.error.message||``)?(p=!0,e().from(`votes`).select(`poll_id, username, answer`)):t:(p=!1,t)}async function h(t){let r=n(),a=s(),[d,f,v]=await Promise.all([e().from(`polls`).select(`*`).order(`created_at`,{ascending:!1}),m(),e().from(`members`).select(`id, display_name, team_name`)]);if(d.error||f.error){t.innerHTML=u(d.error||f.error);return}let S=d.data||[],C=f.data||[],w=new Map((v.data||[]).map(e=>[String(e.id),e])),T=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`poll`),E=o(`polls`,S).filter(e=>!T||String(e.id)===T);if(T&&!E.length){t.innerHTML=`<header class="page-head"><h1>Polls</h1></header><section class="state" role="status">This poll is no longer available. <a class="linkbtn" href="#/polls">All polls →</a></section>`;return}let D=T?E:E.filter(e=>e.active),O=T?[]:E.filter(e=>!e.active),k=D.length?`
    ${O.length?`<h2 class="section-title">Open<span class="count">${D.length}</span></h2>`:``}
    ${D.map(e=>x(e,C,w,r,a)).join(``)}`:``,A=O.length?`
    <section class="poll-archive" data-collapse="polls-closed"
             data-collapse-default="folded"
             data-collapse-title="Closed polls"
             data-collapse-badge="${O.length}">
      ${O.map(e=>x(e,C,w,r,a)).join(``)}
    </section>`:``;t.innerHTML=`
    <div id="poll-list" class="polls-page">
      <header class="page-head">
        <h1>Polls</h1>${T?`<a class="linkbtn" href="#/polls">All polls →</a>`:``}
        ${c(`polls`,`Add poll`)}
      </header>
      ${p?`<div class="card note">
          <div class="card-body">Voting is not switched on yet. Run
          <strong>polls_schema.sql</strong> in the Supabase SQL editor, then reload.</div>
        </div>`:``}

      ${r||!S.length?``:`<div class="card note">
          <div class="card-body">Pick your name in the top right to vote.</div>
        </div>`}

      ${S.length?``:i(`No polls yet`,r?``:`Choose your profile to vote when a poll opens.`,r?``:`<button type="button" class="linkbtn" data-open-profile>Choose profile →</button>`)}

      ${k}
      ${A}
    </div>
  `;let j=t.querySelector(`#poll-list`);l(j,()=>h(t)),j.addEventListener(`click`,e=>{let n=e.target.closest(`button[data-answer]`),i=e.target.closest(`button[data-clear-poll]`),a=e.target.closest(`button[data-toggle-poll]`),o=e.target.closest(`button[data-reset-poll]`);if(n)return g(t,n,r);if(i)return _(t,i,r);if(a)return y(t,a);if(o)return b(t,o)})}async function g(t,n,r){if(!r){a(`Pick your name in the top right first`,!0);return}if(n.dataset.mine===`true`)return;n.disabled=!0;let{error:i}=await e().rpc(`cast_vote`,{p_poll_id:Number(n.dataset.poll),p_member_id:Number(r.id),p_answer:n.dataset.answer});if(i){n.disabled=!1,a(v(i),!0);return}a(n.dataset.had===`true`?`Vote changed`:`Vote counted`),h(t)}async function _(t,n,r){if(!r)return;n.disabled=!0;let{error:i}=await e().rpc(`clear_vote`,{p_poll_id:Number(n.dataset.clearPoll),p_member_id:Number(r.id)});if(i){n.disabled=!1,a(v(i),!0);return}a(`Vote removed`),h(t)}function v(e){let t=e.message||`Could not save your vote`;return/could not find the function|does not exist|schema cache/i.test(t)?`Run polls_schema.sql in Supabase to enable voting`:t}async function y(t,n){let r=n.dataset.active===`true`;n.disabled=!0;let{error:i}=await e().from(`polls`).update({active:!r}).eq(`id`,n.dataset.togglePoll);if(i){a(i.message,!0),n.disabled=!1;return}a(r?`Poll closed`:`Poll reopened`),h(t)}async function b(t,n){if(!confirm(`Delete every vote on this poll? This cannot be undone.`))return;n.disabled=!0;let{error:r}=await e().from(`votes`).delete().eq(`poll_id`,n.dataset.resetPoll);if(r){a(r.message,!0),n.disabled=!1;return}a(`Votes reset`),h(t)}function x(e,n,i,a,o){let s=d(e.options),c=n.filter(t=>t.poll_id===e.id),l=a?c.find(e=>w(e,a)):null;return`
    <article data-story-poll="${f(e.id)}" ${new URLSearchParams(location.hash.split(`?`)[1]||``).get(`poll`)===String(e.id)?`data-route-focus tabindex="-1"`:``} class="card poll ${e.active?`is-open`:``} ${r(`polls`,e)}">
      <header class="poll-head">
        <h3 class="poll-q">${f(e.question)}</h3>
        <div class="meta-row">
          <span class="pill ${e.active?`green`:`grey`}">${e.active?`Open`:`Closed`}</span>
          <span class="muted tiny">${c.length} vote${c.length===1?``:`s`}</span>
          ${l?`<span class="pill">You picked ${f(l.answer)}</span>`:``}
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
    </article>`}function S(e,t,n,r,i,a){let o=n.length||1,s=[...new Set([...t,...n.map(e=>e.answer)])];return s.length?`<div class="results">${s.map(s=>{let c=n.filter(e=>e.answer===s),l=Math.round(c.length/o*100),u=i?.answer===s,d=!t.includes(s),p=e.active&&!d,m=`
      <div class="result-top">
        <span>${u?`<span class="you-dot" aria-hidden="true"></span>`:``}${f(s)}${d?` <span class="muted tiny">(removed)</span>`:``}</span>
        <span class="result-n">${c.length} · ${l}%</span>
      </div>`;return`
      <div class="result ${u?`mine`:``}">
        ${p?`<button class="result-pick" data-poll="${e.id}" data-answer="${f(s)}"
                     data-mine="${u}" data-had="${!!i}"
                     ${a?``:`disabled`}
                     aria-pressed="${u}">${m}</button>`:m}
        <div class="bar"><span style="width:${l}%"></span></div>
        ${c.length?`<div class="voters">${c.map(e=>`<span class="voter ${i&&e===i?`is-you`:``}">${f(C(e,r))}</span>`).join(``)}</div>`:`<div class="voters"><span class="muted tiny">nobody yet</span></div>`}
      </div>`}).join(``)}</div>`:`<p class="muted tiny">This poll has no options yet.</p>`}function C(e,t){return(e.member_id==null?null:t.get(String(e.member_id)))?.display_name||e.username||`Someone`}function w(e,t){return e.member_id==null?String(e.username||``).trim().toLowerCase()===String(t.display_name||``).trim().toLowerCase():String(e.member_id)===String(t.id)}export{h as render};