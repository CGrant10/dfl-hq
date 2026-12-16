import{An as e,Ar as t,B as n,F as r,Hr as i,I as a,Jr as o,L as s,M as c,O as l,R as u,Tr as d,Ur as f,Vr as p,Yt as m,_n as h,_r as g,gn as _,j as v,k as y,qr as b,ur as x,wr as S,yr as C,z as w}from"../app-core-BucuEhoJ.js";import{Bt as T,Ft as E,Ht as D,It as O,Kt as ee,Lt as k,Pt as te,Rt as A,Ut as j,Vt as ne,Wt as M,en as N,ji as re,jt as P,kt as F,nr as I,qt as ie,tr as L,zt as R}from"../home-core-okLOaSf3.js";var z=e=>e!=null&&String(e).trim()!==``&&Number.isFinite(Number(e))?Number(e):null,B=e=>Number.isInteger(Number(e))&&Number(e)>0,V=e=>Math.round(e*100);function ae(e=[]){let t=new Set;return e.filter(e=>e.completed===!0&&B(e.season)&&Number(e.season)>=2010&&Number(e.season)<=2100&&B(e.week)&&Number(e.week)<=18).map(e=>({season:Number(e.season),week:Number(e.week)})).filter(e=>{let n=`${e.season}:${e.week}`;return!t.has(n)&&(t.add(n),!0)}).sort((e,t)=>t.season-e.season||t.week-e.week)}function oe(e,t,n,r){let i=new Map;if(e.archiveComplete!==!0)return i;let a=new Set(ae(t).filter(e=>e.season===n&&e.week<r).map(e=>e.week)),o=new Set;if([...a].some(t=>!(e.matchups||[]).some(e=>Number(e.season)===n&&Number(e.week)===t)))return i;for(let t of e.matchups||[]){if(Number(t.season)!==n||!a.has(Number(t.week))||!B(t.roster1)||!B(t.roster2)||Number(t.roster1)===Number(t.roster2))continue;let e=`${t.week}:${[Number(t.roster1),Number(t.roster2)].sort((e,t)=>e-t).join(`:`)}`;if(o.has(e))continue;o.add(e);let r=z(t.score1),s=z(t.score2);for(let[e,n,a]of[[t.roster1,r,s],[t.roster2,s,r]]){let t=i.get(String(e))||{wins:0,losses:0,ties:0,known:!0};n===null||a===null?t.known=!1:V(n)===V(a)?t.ties++:n>a?t.wins++:t.losses++,i.set(String(e),t)}}return i}function se(e,{name:t=(e,t,n)=>({label:`Roster ${n}`,memberId:null}),records:n=new Map}={}){let r=[],i=new Set,a=!1;for(let o of e.games||[]){if(!B(o.matchup_id)||i.has(String(o.matchup_id))){a=!0;continue}i.add(String(o.matchup_id));let s=(r,i,a)=>({...t(r,Number(e.season),i),roster:i,score:z(a),record:n.get(String(i))||null}),c=s(o.user1,o.roster1,o.score1),l=s(o.user2,o.roster2,o.score2),u=c.score!==null&&l.score!==null&&B(o.roster1)&&B(o.roster2)&&Number(o.roster1)!==Number(o.roster2),d=u?V(c.score)-V(l.score):null,f=u&&d!==0?d>0?c:l:null,p=f?f===c?l:c:null,m=o.winner_roster_id!=null&&(!f||Number(o.winner_roster_id)!==Number(f.roster));r.push({...o,left:c,right:l,scored:u&&!m,tied:u&&!m&&d===0,winner:m?null:f,loser:m?null:p,margin:u&&!m?Math.abs(d)/100:null,total:u&&!m?(V(c.score)+V(l.score))/100:null})}let o=e.completed===!0&&r.length>0&&!a&&r.every(e=>e.scored),s=o?r.map(e=>e.margin):[],c=Math.min(...s),l=Math.max(...s),u=o?r.filter(e=>e.margin===c):[],d=o&&l>0?r.filter(e=>e.margin===l):[],f=o?N({...e,games:r.map(e=>({...e,left:{...e.left,name:e.left.label},right:{...e.right,name:e.right.label}}))})[0]:null,p=r.find(e=>e.winner),m=f?.text||(o?p?`${p.winner.label} beat ${p.loser.label} by ${p.margin.toFixed(2)}. Talk your shit. The scoreboard backs it up.`:`Nobody won. Nobody lost. Everybody gets to argue about this shit.`:null);return{season:Number(e.season),week:Number(e.week),games:r,complete:o,close:u,blowout:d,roast:m}}var H=e=>e===null?`—`:e.toFixed(2),ce=e=>e?.known?`${e.wins}–${e.losses}${e.ties?`–${e.ties}`:``}`:`—`;function le(e,n,r){let i=n=>`<span class="archive-match-team${e.winner===n?` is-winner`:``}">${t({identity:r.find(e=>String(e.id)===String(n.memberId))||{},team_name:n.label})}<span class="archive-match-name">${f(n.label)}</span><b>${H(n.score)}</b></span>`,a=[n.close.includes(e)?e.tied?`Tied finish`:`Closest finish`:``,n.blowout.includes(e)?`Biggest beatdown`:``].filter(Boolean);return`<details class="archive-match" id="archive-match-${e.matchup_id}" data-archive-match="${e.matchup_id}"><summary><span class="archive-match-score">${i(e.left)}${i(e.right)}</span><span class="archive-match-tail"><small>${e.scored?e.tied?`Tie`:a.join(` · `)||`Final`:`Score incomplete`}</small><svg class="ico-sm" aria-hidden="true"><use href="#i-chev-right"></use></svg></span></summary><div class="archive-match-detail"><dl><div><dt>${e.tied?`Result`:`Winning margin`}</dt><dd>${e.tied?`Tie`:H(e.margin)}</dd></div><div><dt>Combined score</dt><dd>${H(e.total)}</dd></div></dl><div class="archive-entering"><span>Entering Week ${n.week}</span>${[e.left,e.right].map(e=>`<div><span>${e.memberId?`<a href="#/profile?id=${f(e.memberId)}">${f(e.label)}</a>`:f(e.label)}</span><b>${ce(e.record)}</b></div>`).join(``)}</div><a class="linkbtn archive-match-open" href="#/clubhouse?season=${n.season}&amp;week=${n.week}&amp;tab=matchups&amp;matchup=${e.matchup_id}">Open matchup <span aria-hidden="true">→</span></a></div></details>`}function ue(e,{lore:t,params:n=new URLSearchParams,loadIndex:r=ee,loadWeek:i=ie,active:a=()=>e.isConnected}={}){let o=e.closest?.(`#view`),s=o?.dataset.routeVisitId?v(o,`archive-week`):null,l=m(),u=s?y(l,s):null,d=!1,p=0,h=[],_=[],b=0,S=0,w=null,T=!1,E=!0,D=()=>!d&&e.isConnected&&a();e.innerHTML=`<section class="archive-week-desk" data-no-swipe aria-label="Weekly archive"><div data-archive-tools></div><div data-archive-content role="region" aria-label="Archived matchups" aria-busy="true"><p class="archive-week-state" role="status">Loading completed weeks…</p></div></section>`;let O=e.querySelector(`[data-archive-tools]`),k=e.querySelector(`[data-archive-content]`),te=()=>{if(!D()||T)return;let e=O.querySelector(`.archive-week-strip`),t=e?.querySelector(`[aria-pressed="true"]`);if(!t||!e.clientWidth)return;let n=e.getBoundingClientRect(),r=t.getBoundingClientRect(),i=r.left<n.left+22?r.left-n.left-22:r.right>n.right-22?r.right-n.right+22:0;i&&(e.scrollLeft+=i)},j=new ResizeObserver(te),ne=e=>{e.target.closest(`.archive-week-strip`)&&(T=!0)};for(let e of[`pointerdown`,`wheel`,`keydown`])O.addEventListener(e,ne,{passive:!0});let M=()=>x(e,{selector:`.archive-match`,active:D,getMotion:()=>g(`gameday-motion`,[`on`,`off`],`on`)===`on`}),N=M(),re=()=>`<div class="archive-season-tools"><label for="archive-season">Season<select id="archive-season">${[...new Set(_.map(e=>e.season))].map(e=>`<option value="${e}"${e===b?` selected`:``}>${e}</option>`).join(``)}</select></label><a class="linkbtn" href="#/clubhouse?season=${b}&amp;week=${S}&amp;tab=recap">Full recap →</a></div><div class="archive-week-strip tabs tabscroll" id="archive-week-picker" role="group" aria-label="Archived week">${_.filter(e=>e.season===b).sort((e,t)=>e.week-t.week).map(e=>`<button type="button" data-archive-week="${e.week}" aria-pressed="${e.week===S}" class="${e.week===S?`on`:``}">Wk ${e.week}</button>`).join(``)}</div>`,P=(e,t)=>t.length?`<button type="button" data-archive-highlight="${t[0].matchup_id}"><small>${e}${t.length>1?` · ${t.length} tied`:``}</small><strong>${H(t[0].margin)}<span> pts</span></strong><span>${t.length>1?`${t.length} matchups`:f(t[0].tied?`${t[0].left.label} & ${t[0].right.label}`:t[0].winner.label)}</span></button>`:``,F=async()=>{let e=++p;w=null,N.stop(),N=M(),k.setAttribute(`aria-busy`,`true`),k.innerHTML=`<p class="archive-week-state" role="status">Loading ${b} · Week ${S}…</p>`;try{let r=await i(b,S);if(!D()||e!==p)return;if(Number(r.season)!==b||Number(r.week)!==S||r.completed!==!0)throw Error(`Week is not complete`);let a=oe(t,h,b,S);if(S===1&&t.archiveComplete===!0)for(let e of r.games)for(let t of[e.roster1,e.roster2])a.set(String(t),{wins:0,losses:0,ties:0,known:!0});w=se(r,{name:A(t),records:a}),k.innerHTML=`<header class="archive-week-heading"><div><h2>Week ${S}</h2></div><span>${w.games.length} matchup${w.games.length===1?``:`s`}</span></header>${w.complete?`<div class="archive-week-highlights">${P(w.close[0]?.tied?`Dead heat`:`Closest finish`,w.close)}${P(`Biggest beatdown`,w.blowout)}</div><p class="archive-week-roast">${f(w.roast)}</p>`:`<p class="archive-week-state" role="status">Some scores are missing. Weekly highlights are unavailable.</p>`}<div class="archive-week-matchups">${w.games.map(e=>le(e,w,t.members||[])).join(``)||`<p class="archive-week-state">No matchups recorded for this week.</p>`}</div>`;let o=n.get(`matchup`);if(o){n.delete(`matchup`);let e=k.querySelector(`[data-archive-match="${CSS.escape(o)}"]`);e&&(N.stop(),N=M(),e.open=!0,e.querySelector(`summary`).focus({preventScroll:!0}),e.scrollIntoView({block:`nearest`,behavior:`instant`}))}}catch{D()&&e===p&&(k.innerHTML=`<p class="archive-week-state" role="status">This week couldn’t load. <button type="button" class="linkbtn" data-archive-retry>Try again</button></p>`)}finally{D()&&e===p&&k.setAttribute(`aria-busy`,`false`)}},I=(t,n,{focus:r=!1}={})=>{let i=b!==t;if(b=t,S=n,T=E&&!!e.closest(`[data-route-returning="true"]`),E=!1,s&&c(l,s,{season:t,week:n}),C(`history-season`,String(t)),C(`archive-week-${t}`,String(n)),i||!O.firstElementChild)O.innerHTML=re(),j.disconnect(),j.observe(O.querySelector(`.archive-week-strip`));else{for(let e of O.querySelectorAll(`[data-archive-week]`)){let t=Number(e.dataset.archiveWeek)===n;e.setAttribute(`aria-pressed`,String(t)),e.classList.toggle(`on`,t)}O.querySelector(`a`).href=`#/clubhouse?season=${t}&week=${n}&tab=recap`}let a=O.querySelector(`[data-archive-week="${n}"]`);return te(),r&&a?.focus({preventScroll:!0}),F()},L=async()=>{let e=++p;try{if(h=await r(),!D()||e!==p)return;if(_=ae(h),!_.length){k.innerHTML=`<p class="archive-week-state" role="status">No finished weeks are available yet.</p>`,k.setAttribute(`aria-busy`,`false`);return}let t=[...new Set(_.map(e=>e.season))],i=Number(n.get(`season`)),a=s?t.includes(u?.season)?u.season:t[0]:Number(g(`history-season`,t.map(String),String(t[0]))),o=t.includes(i)?i:a,c=_.filter(e=>e.season===o).map(e=>e.week),l=Number(n.get(`week`)),d=s?u?.season===o&&c.includes(u.week)?u.week:c[0]:Number(g(`archive-week-${o}`,c.map(String),String(c[0])));if(n.has(`season`)&&!t.includes(i)||n.has(`week`)&&!c.includes(l)){k.innerHTML=`<p class="archive-week-state" role="status">That finished week is unavailable. <a class="linkbtn" href="#/history?tab=weeks">Latest completed weeks →</a></p>`,k.setAttribute(`aria-busy`,`false`);return}await I(o,c.includes(l)?l:d)}catch{D()&&e===p&&(k.innerHTML=`<p class="archive-week-state" role="status">The weekly archive couldn’t load. <button type="button" class="linkbtn" data-archive-index-retry>Try again</button></p>`,k.setAttribute(`aria-busy`,`false`))}},R=e=>{let t=e.target.closest(`button`);if(!(!t||!D())){if(t.hasAttribute(`data-archive-week`)){let e=Number(t.dataset.archiveWeek);e!==S&&I(b,e,{focus:!0})}if(t.hasAttribute(`data-archive-retry`)&&F(),t.hasAttribute(`data-archive-index-retry`)&&L(),t.hasAttribute(`data-archive-highlight`)){let e=k.querySelector(`[data-archive-match="${t.dataset.archiveHighlight}"]`);e&&(N.stop(),N=M(),e.open=!0,e.querySelector(`summary`).focus({preventScroll:!0}),e.scrollIntoView({block:`nearest`,behavior:`instant`}))}}},z=e=>{if(e.target.id===`archive-season`){let t=Number(e.target.value),n=_.filter(e=>e.season===t).map(e=>e.week),r=n.includes(S)?S:n[0];I(t,r),O.querySelector(`select`).focus({preventScroll:!0})}};return e.addEventListener(`click`,R),e.addEventListener(`change`,z),{ready:L(),stop(){d=!0,p++,j.disconnect();for(let e of[`pointerdown`,`wheel`,`keydown`])O.removeEventListener(e,ne);N.stop(),e.removeEventListener(`click`,R),e.removeEventListener(`change`,z)}}}var de={QB:12,RB:24,WR:30,TE:12},fe=[.5,.3,.2],pe=[1,.5,.25],me=new Set([`907844411101487104`,`907840843644805120`]);function he(e=[]){return e.filter(e=>e?.type===`trade`&&e?.status===`complete`&&e?.details?.status===`complete`)}function ge(e){let t=new Map;for(let n of e?.details?.roster_ids||[])t.set(String(n),[]);for(let[n,r]of Object.entries(e?.details?.adds||{})){let e=String(r);t.has(e)||t.set(e,[]),t.get(e).push(String(n))}return[...t.entries()].map(([e,t])=>({rosterId:e,playerIds:t}))}function _e(e,t){return String(e?.[t]?.p||e?.[t]?.position||``).toUpperCase()}function ve(e,t,n,r){let i=new Map(Object.keys(de).map(e=>[e,[]]));for(let[a,o]of Object.entries(t.get(e)||{})){let t=_e(r,a);if(!i.has(t))continue;let s=re(o,n.get(e));s!=null&&i.get(t).push(s)}return new Map([...i].map(([e,t])=>(t.sort((e,t)=>t-e),[e,t[de[e]-1]??t.at(-1)??0])))}function ye(e,t,n,r,i,a,o){let s=[];for(let e=Number(t);e<=Math.min(Number(t)+2,n);e++)r.has(e)&&i.has(e)&&s.push(e);if(!s.length)return null;let c=s.reduce((e,t,n)=>e+fe[n],0),l=[];for(let t of e){let e=_e(a,t);if(!de[e]){l.push(0);continue}let n=s.reduce((n,a,s)=>{let c=re(r.get(a)?.[t],i.get(a))||0,l=o.get(a)?.get(e)||0;return n+Math.max(0,c-l)*fe[s]},0)/c;l.push(n)}l.sort((e,t)=>t-e);let u=l.reduce((e,t,n)=>e+t*(pe[n]??.1),0);return Math.round(u*10)/10}function be({trades:e=[],latestSeason:t=0,statsBySeason:n=new Map,scoringBySeason:r=new Map,players:i={}}={}){let a=new Map([...n.keys()].map(e=>[e,ve(e,n,r,i)]));return he(e).filter(e=>!me.has(String(e?.details?.transaction_id||``))).map(e=>{let o=ge(e).map(o=>({...o,outcome:ye(o.playerIds,e.season,t,n,r,i,a)}));return o.length<2||o.some(e=>e.outcome==null||!e.playerIds.length)?null:(o.sort((e,t)=>t.outcome-e.outcome),{trade:e,winner:o[0],loser:o.at(-1),gap:Math.round((o[0].outcome-o.at(-1).outcome)*10)/10})}).filter(e=>e&&e.gap>0).sort((e,t)=>t.gap-e.gap)}function xe({text:e,field:t,key:n,canEdit:r=!1}={}){let i=e||`—`;return r?`<button type="button" class="name-pick" data-ui-name data-name-pick="${f(t)}"
    data-name-key="${f(n)}" title="Change ${f(i)}">${f(i)}</button>`:`<span data-ui-name title="${f(i)}">${f(i)}</span>`}function Se(e,t,n){e&&e.addEventListener(`click`,e=>{let r=e.target.closest(`[data-name-pick]`);if(!r||r.dataset.open===`1`)return;let i=r.dataset.namePick,a=r.dataset.nameKey,o=r.textContent.trim(),s=document.createElement(`select`);s.className=`name-pick-select`,s.innerHTML=`<option value="">— nobody —</option>`+(t||[]).map(e=>`<option value="${f(e.id)}"${e.display_name===o?` selected`:``}>${f(e.display_name)}</option>`).join(``),r.dataset.open=`1`,r.replaceWith(s),s.focus();let c=()=>{s.isConnected&&(r.dataset.open=``,s.replaceWith(r))},l=!1;s.addEventListener(`change`,async()=>{if(!l){l=!0,s.disabled=!0;try{await n({field:i,key:a,memberId:s.value?Number(s.value):null})}catch(e){l=!1,s.disabled=!1,e?.message&&(s.title=e.message)}}}),s.addEventListener(`blur`,()=>{l||c()})})}var Ce=/set_season_result|champion_locked|schema cache|does not exist/i,we=e=>Ce.test(e?.message||``);async function Te({season:t,field:n,memberId:r=null}){let i=n===`champion`,{data:a,error:o}=await e().rpc(`set_season_result`,{target_season:Number(t),champion_member_id:i?r:null,last_place_member_id:i?null:r,set_champion:i,set_last_place:!i});if(o)throw Error(we(o)?`Run season_result_override_schema.sql in Supabase first`:o.message||`That could not be saved`);return Array.isArray(a)?a[0]:a}var Ee={Champion:`i-trophy`,"Runner Up":`i-medal`,Award:`i-award`,Record:`i-record`,Moment:`i-moment`};function De(e){return`<svg class="ico-sm" aria-hidden="true"><use href="#${Ee[e]||`i-award`}"></use></svg>`}var U=`fame`,W=null,G=0,K=null,q=()=>{};function Oe(){q(),window.removeEventListener(`pagehide`,q),q=()=>{},G++,K?.stop(),K=null}async function J(e){K?.stop(),K=null;let t=++G,s=l(e,`history`),u=v(e,`history`),d=m(),f=s===`restore`?y(d,u):null;s===`fresh`?(U=`weeks`,W=null):f&&(U=f.tab||`weeks`,W=f.season),window.removeEventListener(`pagehide`,q),q=()=>{e.isConnected&&c(d,u,{tab:U,season:W})},window.addEventListener(`pagehide`,q);let h=new URLSearchParams(location.hash.split(`?`)[1]||``),g=h.get(`tab`);[`weeks`,`fame`,`moments`,`seasons`,`alltime`,`records`].includes(g)&&(U=g);let _=Number(h.get(`season`));Number.isInteger(_)&&_>=2010&&_<=2100&&(W=_,C(`history-season`,String(W)));let b=Number(h.get(`entry`));b&&(U=`fame`),e.innerHTML=`<header class="utility-head archive-page-head"><h1>History</h1></header>`+o(`Reading the record book…`);let x=await te();if(t!==G||!e.isConnected)return;if(x.error){e.innerHTML=`<header class="utility-head archive-page-head"><h1>History</h1></header>`+i(x.error);return}if(!x.manual.length&&!x.leagues.length){e.innerHTML=`<header class="utility-head archive-page-head"><h1>History</h1></header>
      <div id="hist-body">
        ${p(`No league history yet.`)}
        ${a()?`<div class="row-end">${r(`history`,`Add entry`)}</div>`:``}
      </div>`,n(e.querySelector(`#hist-body`),()=>{P(),J(e)});return}e.innerHTML=`
    <header class="utility-head archive-page-head"><h1>History</h1></header>
    <!--
      History sections stay in one native horizontal strip, and .tabs has always been a horizontal
      scroller - the problem was that it did not look like one. At 375px the
      strip is wider than the screen with nothing to say so, so "Records"
      simply did not exist unless you happened to swipe. tabscroll adds the
      edge fade, the snap and the keyboard roles; scrollTabIntoView() below
      keeps the current one in shot.
    -->
    <div class="tabs tabscroll" id="hist-tabs" role="tablist" aria-label="History sections">
      <button type="button" data-tab="weeks" role="tab" aria-selected="${U===`weeks`}" class="${U===`weeks`?`on`:``}">Weeks</button>
      <button data-tab="fame"    role="tab" aria-selected="${U===`fame`}"    class="${U===`fame`?`on`:``}">Hall of Fame</button>
      <button data-tab="moments" role="tab" aria-selected="${U===`moments`}" class="${U===`moments`?`on`:``}">Moments</button>
      <button data-tab="seasons" role="tab" aria-selected="${U===`seasons`}" class="${U===`seasons`?`on`:``}">Yearbook</button>
      <button data-tab="alltime" role="tab" aria-selected="${U===`alltime`}" class="${U===`alltime`?`on`:``}">All-time</button>
      <button data-tab="records" role="tab" aria-selected="${U===`records`}" class="${U===`records`?`on`:``}">Records</button>
    </div>
    <div id="hist-body"></div>
  `;let S=e.querySelector(`#hist-body`),w=h.get(`moment`)&&k(x).find(e=>L(e)===h.get(`moment`)),T=()=>{if(K?.stop(),K=null,U===`weeks`){K=ue(S,{lore:x,params:new URLSearchParams(h),active:()=>t===G&&e.isConnected});return}if(U===`moments`&&h.has(`moment`)&&!w){S.innerHTML=`<section class="state" role="status" data-route-focus tabindex="-1">This archive entry has changed. <a class="linkbtn" href="#/history?tab=moments">Latest moments →</a></section>`;return}if(U===`moments`&&w){S.innerHTML=`<section class="card" data-route-focus tabindex="-1">${Ie(w)}<a class="linkbtn" href="#/history?tab=moments">All moments →</a></section>`;return}if(U===`records`)return We(S,x);S.innerHTML=U===`fame`?ke(x):U===`moments`?Fe(x):U===`seasons`?Le(x):He(x)};if(e.querySelector(`#hist-tabs`).addEventListener(`click`,t=>{let n=t.target.closest(`button[data-tab]`);n&&(U=n.dataset.tab,C(`history-tab`,U),e.querySelectorAll(`#hist-tabs button`).forEach(e=>{let t=e.dataset.tab===U;e.classList.toggle(`on`,t),e.setAttribute(`aria-selected`,String(t))}),X(n),T())}),S.addEventListener(`click`,t=>{let n=t.target.closest(`button[data-season]`);n&&(W=Number(n.dataset.season),C(`history-season`,String(W)),T(),X(e.querySelector(`#year-picker button[data-season="${W}"]`)),e.querySelector(`#hist-tabs`)?.scrollIntoView({block:`start`}))}),n(S,()=>{P(),J(e)}),Se(S,x.members||[],async({field:t,key:n,memberId:r})=>{await Te({season:Number(n),field:t,memberId:r}),P(),J(e)}),T(),K&&await K.ready,!(t!==G||!e.isConnected)){if(h.get(`owner`)?I([...e.querySelectorAll(`[data-history-owner]`)].find(e=>e.dataset.historyOwner===h.get(`owner`))):h.has(`season`)&&I(e.querySelector(`.yb-champ`)),b){let t=e.querySelector(`[data-history-entry="${b}"]`);t&&(t.setAttribute(`data-route-focus`,``),t.tabIndex=-1)}X(e.querySelector(`#hist-tabs button[data-tab="${U}"]`)),U===`seasons`&&X(e.querySelector(`#year-picker button[data-season="${W}"]`))}}function Y(e){let t=`${f(e.label)}${e.sub&&e.sub!==e.label?`<div class="muted tiny">${f(e.sub)}</div>`:``}`;return e.memberId?`<a href="#/profile?id=${e.memberId}" class="plainlink">${t}</a>`:t}function ke(e){let n=A(e),i=n=>t({team_name:n.label,identity:(e.members||[]).find(e=>String(e.id)===String(n.memberId))||{}}),o=e.leagues.filter(e=>e.champion_user_id||e.champion_roster_id).sort((e,t)=>t.season-e.season),s=[...b(w(`history`,e.manual),`year`).entries()].sort((e,t)=>t[0]-e[0]);return`
    ${o.length?`
      <section class="archive-cabinet" aria-label="League champions">
        <header class="archive-cabinet-head"><h2>Champions</h2><span>${o.length} seasons</span></header>
        <ol class="archive-seasons">
          ${o.map((e,t)=>{let r=n(e.champion_user_id,e.season,e.champion_roster_id),o=e.runner_up_user_id||e.runner_up_roster_id?n(e.runner_up_user_id,e.season,e.runner_up_roster_id):null;return`<li class="archive-season${t===0?` is-featured`:``}">
              <header class="archive-season-head"><span><strong>${f(e.season)}</strong></span><span class="archive-title-label">${De(`Champion`)} Champion</span></header>
              <div class="archive-winner">${i(r)}<div>${a()?xe({text:r.label,field:`champion`,key:e.season,canEdit:!0}):Y(r)}${e.champion_locked?`<small class="archive-lock">Set by hand</small>`:``}</div></div>
              ${o?`<div class="archive-runner"><small>Runner-up</small><div>${i(o)}${Y(o)}</div></div>`:`<div class="archive-runner"><small>Runner-up</small><span>Not recorded</span></div>`}
            </li>`}).join(``)}
        </ol>
        <p class="archive-source">Sleeper playoff results · manually corrected seasons are marked. 2017–18 were played on another app; 2019’s winner was later removed from the league.</p>
      </section>`:``}

    ${s.length?s.map(([e,t])=>`
          <div class="section-head">
            <h2>${f(e)}</h2>
            ${r(`history`,`Add entry`,{year:e})}
          </div>
          <div class="card schedule">${je(t).map(Me).join(``)}</div>`).join(``):`<div class="card"><div class="card-body muted">${o.length?`No additional stories yet.`:`No league history yet.`}</div>
           ${a()?`<div class="row-end">${r(`history`,`Add entry`)}</div>`:``}
         </div>`}
  `}var Ae=[`Champion`,`Runner Up`,`Award`,`Record`,`Moment`];function je(e){let t=e=>{let t=Ae.indexOf(e);return t===-1?99:t};return[...e].sort((e,n)=>t(e.category)-t(n.category))}function Me(e){return`
    <div class="evrow ${u(`history`,e)}" data-history-entry="${f(e.id)}">
      <div class="evicon" aria-hidden="true">${De(e.category)}</div>
      <div class="evbody">
        <div class="evtop">
          <span class="evtitle">${f(e.winner||e.category)}</span>
          <span class="pill">${f(e.category)}</span>
        </div>
        ${e.notes?`<div class="evnote">${f(e.notes)}</div>`:``}
        ${s(`history`,e,{compact:!0})}
      </div>
    </div>`}var Ne={championship:`i-trophy`,title:`i-trophy`,commissioner:`i-moment`,golf:`i-golf`,arena:`i-arena`,streak:`i-record`,heartbreak:`i-medal`,blowout:`i-record`,nailbiter:`i-record`,high:`i-record`,low:`i-record`,rivalry:`i-versus`},Pe={championship:`Champion`,title:`The final`,commissioner:`From the commissioner`,golf:`Golf`,arena:`Arena`,streak:`Streak`,heartbreak:`Hard luck`,blowout:`Blowout`,nailbiter:`Nail-biter`,high:`Highest week`,low:`Lowest week`,rivalry:`Rivalry`};function Fe(e){let t=k(e);if(!t.length)return`<div class="state">
      <span class="state-title">Nothing to remember yet</span>
      <span>Sync Sleeper from the Admin page, or write the first one down.</span>
    </div>${a()?`<div class="row-end">${r(`history`,`Add a moment`)}</div>`:``}`;let n=b(t,e=>e.season??`—`),i=[...n.keys()].sort((e,t)=>(Number(t)||0)-(Number(e)||0));return`
    <p class="page-sub" style="margin-bottom:14px">
      ${t.length} moments · read off every game on record
      <span class="muted">· nothing here is invented</span>
    </p>
    ${i.map((e,t)=>{let r=n.get(e);return`
      <div class="card momentlist" data-collapse="hist-moments-${f(e)}"
           data-collapse-title="${f(e)}"
           data-collapse-badge="${r.length} moment${r.length===1?``:`s`}"
           ${t===0?``:`data-collapse-default="folded"`}>
        ${r.map(Ie).join(``)}
      </div>`}).join(``)}
    ${a()?`<div class="row-end">${r(`history`,`Add a moment`)}</div>`:``}
  `}function X(e){if(e)try{e.scrollIntoView({inline:`nearest`,block:`nearest`})}catch{}}function Ie(e){let t=e.kind===`commissioner`&&e.category?e.category:Pe[e.kind]||`Moment`,n=`
    <svg class="ico-sm moment-ico" aria-hidden="true"><use href="#${Ne[e.kind]||`i-moment`}"></use></svg>
    <span class="moment-body">
      <span class="moment-kind">${f(t)}</span>
      <strong class="moment-head">${f(e.headline)}</strong>
      ${e.detail?`<span class="moment-detail">${f(e.detail)}</span>`:``}
    </span>`;return e.href?`<a class="moment is-${f(e.kind)}" href="${f(e.href)}">${n}</a>`:`<div class="moment is-${f(e.kind)}">${n}</div>`}function Le(e){let t=[...new Set(e.standings.map(e=>e.season))].sort((e,t)=>t-e);if(!t.length)return p(`No season standings yet. Sync Sleeper from the Admin page.`);t.includes(W)||(W=t.find(t=>e.standings.some(e=>e.season===t&&e.wins+e.losses+e.ties>0))??t[0]);let n=M(e,W),r=`<div class="tabs tabscroll" id="year-picker" role="tablist"
                       aria-label="Season">${t.map(e=>`<button data-season="${e}" role="tab" aria-selected="${e===W}"
             class="${e===W?`on`:``}">${e}</button>`).join(``)}</div>`;return n.played?`
    ${r}
    ${Re(n)}
    ${ze(n)}
    ${Be(n)}
    ${Ve(n,!0)}
  `:`${r}
      <div class="state">
        <span class="state-title">${f(W)} has not been played</span>
        <span>The teams are set. The yearbook writes itself once the games start.</span>
      </div>
      ${Ve(n,!1)}`}function Re(e){return e.champion?`
    <section class="yb-champ">
      <span class="yb-kicker">
        <svg class="ico-sm" aria-hidden="true"><use href="#i-trophy"></use></svg>
        ${f(e.season)} champion
      </span>
      <strong class="yb-name">${f(e.champion.label)}</strong>
      ${e.champion.sub&&e.champion.sub!==e.champion.label?`<span class="yb-sub">${f(e.champion.sub)}</span>`:``}
      ${e.runnerUp?`<span class="yb-runner">Runner-up · ${f(e.runnerUp.label)}</span>`:``}
    </section>`:`<div class="card"><div class="card-title">${f(e.season)}</div>
      <div class="card-body muted">No champion recorded for this season.</div></div>`}function ze(e){if(!e.title)return``;let t=e.title;return`
    <div class="card">
      <div class="card-title">The final · Week ${f(t.week)}</div>
      <div class="yb-final">
        <div class="yb-side">
          <b>${t.champScore.toFixed(2)}</b>
          <span>${f(e.name(t.champUser,t.season,t.champRoster).label)}</span>
        </div>
        <div class="yb-by">by ${t.margin.toFixed(2)}</div>
        <div class="yb-side is-down">
          <b>${t.runnerScore.toFixed(2)}</b>
          <span>${f(e.name(t.runnerUser,t.season,t.runnerRoster).label)}</span>
        </div>
      </div>
    </div>`}function Be(e){let t=e.moments.filter(e=>e.kind!==`championship`&&e.kind!==`title`);return t.length?`
    <h2 class="section-title">${f(e.season)} in moments</h2>
    <div class="card momentlist">${t.map(Ie).join(``)}</div>`:``}function Ve(e,t){return`
    <h2 class="section-title">${t?`Final standings`:`Teams`}</h2>
    <div class="card">
      <div class="tblwrap">
        <table class="tbl">
          <thead>
            <tr><th>#</th><th>Team</th><th>Record</th><th class="num">PF</th><th class="num">PA</th></tr>
          </thead>
          <tbody>
            ${e.standings.map(n=>`
              <tr data-history-owner="${f(n.sleeper_user_id)}">
                <td>
                  ${t?n.rank??`—`:`—`}
                  ${t&&n.made_playoffs?`<span class="pill green tiny">P</span>`:``}
                </td>
                <td>${Y(e.name(n.sleeper_user_id,e.season,n.roster_id))}</td>
                <td>${n.wins}-${n.losses}${n.ties?`-`+n.ties:``}</td>
                <td class="num">${Math.round(n.points_for).toLocaleString()}</td>
                <td class="num">${Math.round(n.points_against).toLocaleString()}</td>
              </tr>`).join(``)}
          </tbody>
        </table>
      </div>
      <div class="card-meta">
        ${t?`P marks a playoff berth · ${e.games} games over ${e.weeks} weeks.`:`This season has not been played yet.`}
      </div>
    </div>`}function He(e){if(!e.standings.length)return p(`No career records yet. Sync Sleeper from the Admin page.`);let t=A(e),n=Xe(e.leagues,`champion_user_id`),r=[...b(e.standings,`sleeper_user_id`).entries()].filter(([e])=>e!=null).filter(([t])=>e.users.some(e=>e.sleeper_user_id===t)).map(([e,r])=>{let i=$(r,`wins`),a=$(r,`losses`),o=$(r,`ties`),s=i+a+o,c=r.filter(e=>e.rank!=null);return{who:t(e),wins:i,losses:a,ties:o,winPct:s?(i+o/2)/s:0,pointsFor:$(r,`points_for`),avgFinish:c.length?c.reduce((e,t)=>e+t.rank,0)/c.length:null,playoffs:r.filter(e=>e.made_playoffs).length,titles:n.get(e)||0,seasons:r.length}}).sort((e,t)=>t.winPct-e.winPct||t.titles-e.titles||t.pointsFor-e.pointsFor),i=new Set(e.standings.map(e=>e.season)).size;return`
    <div class="card">
      <div class="card-title">All-time records</div>
      <div class="tblwrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>Owner</th><th>Record</th><th class="num">Win %</th>
              <th class="num">Titles</th><th class="num">Playoffs</th>
              <th class="num">Avg finish</th><th class="num">Points</th>
            </tr>
          </thead>
          <tbody>
            ${r.map(e=>`
              <tr>
                <td>${Y(e.who)}</td>
                <td>${e.wins}-${e.losses}${e.ties?`-`+e.ties:``}</td>
                <td class="num">${(e.winPct*100).toFixed(1)}%</td>
                <td class="num">${e.titles||`—`}</td>
                <td class="num">${e.playoffs}</td>
                <td class="num">${e.avgFinish?e.avgFinish.toFixed(1):`—`}</td>
                <td class="num">${Math.round(e.pointsFor).toLocaleString()}</td>
              </tr>`).join(``)}
          </tbody>
        </table>
      </div>
      <div class="card-meta">
        ${i} season${i===1?``:`s`} of history. Tap an owner for their profile.
      </div>
    </div>`}var Z=null;async function Ue(){if(Z)return Z;let{data:t,error:n}=await e().from(`sleeper_transactions`).select(`season, week, type, status, details`).eq(`type`,`trade`).eq(`status`,`complete`);return Z={trades:t||[],error:n||null},Z}async function We(e,t){e.innerHTML=o(`Reading every week ever played…`);let n=await Ue(),r=A(t),i=D(t.matchups);if(!i.length){e.innerHTML=p(`No weekly scores synced yet. Run a Sleeper sync from the Admin page.`);return}let a=i.filter(e=>e.score>0),s=t.matchups.filter(R),c=ne(i),l=Ge(t.standings),u=F(c.map(e=>e.win).filter(Boolean),e=>e.run),m=F(c.map(e=>e.loss).filter(Boolean),e=>e.run),h=F(a,e=>e.score),g=F(a,e=>-e.score),_=F(s,e=>O(e)),v=F(s.filter(e=>O(e)>0),e=>-O(e)),y=F(s,e=>Number(e.score1)+Number(e.score2)),b=F(a.filter(e=>!e.won&&!e.tie),e=>e.score),x=e=>r(e.user,e.season,e.roster),C=(e,t)=>{let n=t(e);return r(n.user,e.season,n.roster).label};e.innerHTML=`
    
    <p class="page-sub" style="margin-bottom:14px">
      ${s.length} games · ${f(S)} onward
      <span class="muted">· ${f(S-d)} earlier seasons predate the records</span>
    </p>

    <section class="card recbook records-fold" data-collapse="hist-records-week"
             data-collapse-title="Single week" data-collapse-badge="6 records"
             data-collapse-default="folded">
      ${Q(`Highest score`,h&&h.score.toFixed(2),h&&x(h).label,h&&`${h.season} · Week ${h.week}`)}
      ${Q(`Lowest score`,g&&g.score.toFixed(2),g&&x(g).label,g&&`${g.season} · Week ${g.week}`)}
      ${Q(`Biggest blowout`,_&&O(_).toFixed(2)+` pts`,_&&C(_,j),_&&`beat ${C(_,E)} · ${_.season} Wk ${_.week}`)}
      ${Q(`Closest finish`,v&&O(v).toFixed(2)+` pts`,v&&C(v,j),v&&`over ${C(v,E)} · ${v.season} Wk ${v.week}`)}
      ${Q(`Highest combined`,y&&(Number(y.score1)+Number(y.score2)).toFixed(2),y&&`${C(y,j)} v ${C(y,E)}`,y&&`${y.season} · Week ${y.week}`)}
      ${Q(`Best losing score`,b&&b.score.toFixed(2),b&&x(b).label,b&&`lost ${b.against.toFixed(2)} · ${b.season} Wk ${b.week}`)}
    </section>

    <section class="card recbook records-fold" data-collapse="hist-records-seasons"
             data-collapse-title="Seasons &amp; streaks" data-collapse-badge="4 records"
             data-collapse-default="folded">
      ${Q(`Most points, season`,l.points&&l.points.points_for.toFixed(2),l.points&&r(l.points.sleeper_user_id,l.points.season,l.points.roster_id).label,l.points&&String(l.points.season))}
      ${Q(`Best record, season`,l.record&&`${l.record.wins}-${l.record.losses}${l.record.ties?`-`+l.record.ties:``}`,l.record&&r(l.record.sleeper_user_id,l.record.season,l.record.roster_id).label,l.record&&String(l.record.season))}
      ${Q(`Longest win streak`,u&&u.run+` weeks`,u&&r(u.user).label,u&&T(u.from,u.to))}
      ${Q(`Longest losing streak`,m&&m.run+` weeks`,m&&r(m.user).label,m&&T(m.from,m.to))}
    </section>

    ${n.error?``:Ke(n.trades,t)}
  `;let w=e.querySelector(`[data-fleece-board]`);w&&Je(n.trades,t).then(e=>{w.isConnected&&(w.innerHTML=e.error?`<p class="muted tiny">Historical trade outcomes could not be loaded.</p>`:Ye(e.rankings,t,e.players))})}function Q(e,t,n,r){return t?`
    <div class="rec">
      <span class="rec-label">${f(e)}</span>
      <span class="rec-who">
        ${f(n||`—`)}
        ${r?`<span class="rec-when">${f(r)}</span>`:``}
      </span>
      <span class="rec-val">${f(t)}</span>
    </div>`:``}function Ge(e){let t=(e||[]).filter(e=>e.wins+e.losses+e.ties>0);return{points:F(t,e=>Number(e.points_for)||0),record:F(t,e=>{let t=e.wins+e.losses+e.ties;return t?(e.wins+e.ties/2)/t+t/1e3:0})}}function Ke(e,t){let n=e.filter(e=>e.status===`complete`&&e.details?.status===`complete`);if(!n.length)return``;let r=new Map;for(let e of n)for(let t of e.details?.roster_ids||[]){let n=`${e.season}:${t}`;r.set(n,(r.get(n)||0)+1)}let i=new Map(t.standings.map(e=>[`${e.season}:${e.roster_id}`,e.sleeper_user_id])),a=new Map;for(let[e,t]of r){let n=i.get(e);n&&a.set(n,(a.get(n)||0)+t)}let s=A(t),c=[...a.entries()].map(([e,t])=>({who:s(e),n:t})).sort((e,t)=>t.n-e.n).slice(0,5);return c.length?`<section class="card records-fold records-trades" data-collapse="hist-records-trades"
                  data-collapse-title="Trades" data-collapse-badge="${n.length} completed"
                  data-collapse-default="folded">
    <div class="trade-fleece-shell" data-fleece-board>${o(`Grading the completed trades…`)}</div>
    <div class="recbook trade-leaders">
      ${c.map((e,t)=>`
        <div class="rec">
          <span class="rec-label">${t===0?`Most trades`:``}</span>
          <span class="rec-who">${f(e.who.label)}</span>
          <span class="rec-val">${e.n}</span>
        </div>`).join(``)}
    </div>
  </section>`:``}var qe=null;async function Je(e,t){return qe||(qe=(async()=>{try{let n=new Date().getFullYear()-1,r=t.leagues.filter(e=>e.scoring_settings&&(e.status===`complete`||Number(e.season)<=n)).map(e=>Number(e.season)).filter(Number.isFinite),i=Math.max(0,...r),a=new Map(t.leagues.map(e=>[Number(e.season),e.scoring_settings])),o=[...new Set(e.flatMap(e=>{let t=[];for(let n=Number(e.season);n<=Math.min(Number(e.season)+2,i);n++)a.get(n)&&t.push(n);return t}))].sort(),[s,...c]=await Promise.all([_(),...o.map(h)]);return{players:s,rankings:be({trades:e,latestSeason:i,statsBySeason:new Map(o.map((e,t)=>[e,c[t]?.data||{}])),scoringBySeason:a,players:s}),error:null}}catch(e){return{players:{},rankings:[],error:e}}})(),qe)}function Ye(e,t,n){if(!e.length)return`<p class="muted tiny">No completed trade has enough post-trade history to grade yet.</p>`;let r=A(t),i=new Map(t.standings.map(e=>[`${e.season}:${e.roster_id}`,e.sleeper_user_id])),a=(e,t)=>r(i.get(`${e.season}:${t.rosterId}`),e.season,t.rosterId).label,o=e=>e.playerIds.map(e=>`<b class="fleece-player">${f(n[e]?.n||`Player ${e}`)}</b>`).join(``),s=(e,t)=>`<article class="fleece-card">
    <div class="fleece-top"><div class="fleece-rank">#${t+1}</div><div class="fleece-meta">Week ${f(e.trade.week||`—`)}<b>+${f(e.gap.toFixed(1))} starter-impact gap</b></div></div>
    <div class="fleece-compare">
      <div class="fleece-side is-winner"><small>BEST SIDE</small><strong>${f(a(e.trade,e.winner))}</strong><div class="fleece-assets"><em>RECEIVED</em>${o(e.winner)}</div></div>
      <span class="fleece-vs" aria-hidden="true">VS</span>
      <div class="fleece-side is-loser"><small>WORST SIDE</small><strong>${f(a(e.trade,e.loser))}</strong><div class="fleece-assets"><em>RECEIVED</em>${o(e.loser)}</div></div>
    </div>
  </article>`,c=new Map;for(let t of e){let e=Number(t.trade.season);c.has(e)||c.set(e,[]),c.get(e).push(t)}return`<div class="fleece-head"><div><strong>Biggest fleeces</strong><span>Each season ranked independently</span></div><span class="pill">TOP 5 / SEASON</span></div>
    <div class="fleece-seasons">${[...c.entries()].sort((e,t)=>t[0]-e[0]).map(([e,t])=>`
      <section class="card fleece-season" data-collapse="hist-fleeces-${f(e)}"
               data-collapse-title="${f(e)}"
               data-collapse-badge="${Math.min(5,t.length)} ranked trade${Math.min(5,t.length)===1?``:`s`}"
               data-collapse-default="folded">
        <div class="fleece-list">${t.slice(0,5).map(s).join(``)}</div>
      </section>`).join(``)}</div>
    <p class="fleece-method"><strong>Starter-impact gap</strong> measures each acquired player’s DFL points above a position-specific replacement starter in the completed trade season and up to two seasons after it. Those seasons count 50/30/20, while extra package pieces receive diminishing weight (100/50/25/10) so several bench players cannot outweigh one elite starter by volume alone. The active season and pending trades are never graded, and only transactions marked complete count.</p>`}function $(e,t){return e.reduce((e,n)=>e+Number(n[t]||0),0)}function Xe(e,t){let n=new Map;for(let r of e){let e=r[t];e&&n.set(e,(n.get(e)||0)+1)}return n}export{Oe as leave,J as render};