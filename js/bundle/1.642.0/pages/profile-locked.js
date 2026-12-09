import{$ as e,Br as t,Cr as n,Ct as r,Dr as i,Dt as a,Er as o,G as s,J as c,Kr as l,Kt as u,On as d,Ot as f,R as p,Rr as m,St as h,Wr as g,Wt as _,Yr as v,Yt as y,Zt as b,_t as x,bt as S,gt as C,i as w,nn as T,q as E,qt as D,t as O,ut as k,vt as A,wr as j,wt as ee,xr as te,yt as ne,zr as re}from"../app-core-DuB-4V_J.js";import{$t as M,G as ie,Kt as ae,T as oe,U as se,Ut as N,W as ce,Zt as le,k as ue,qt as P,v as de,w as fe,x as pe}from"../home-core-w5PgUVST.js";import{t as me}from"../fact-share-4LVIxZQu.js";import{d as he,i as ge,t as _e}from"../rivalry-story-model-C9Vxkm4J.js";import{a as ve,l as ye,r as be,u as xe}from"../notifications-rCb9H_tc.js";var{BG:Se,CARD:Ce,LINE:we,INK:Te,MUTED:Ee,GOLD:De,ACCENT:Oe,OK:ke,BRAND_RED:Ae,BRAND_YELLOW:je}=de,F=e=>Number.isFinite(Number(e))?Number(e):null,I=e=>F(e)==null?`—`:F(e).toFixed(1);function L(e){let t=F(e);if(t==null)return`—`;let n=[`th`,`st`,`nd`,`rd`],r=t%100;return t+(n[(r-20)%10]||n[r]||n[0])}function R(e){let t=F(e?.run);return t&&t>0?String(t):null}function Me({member:e,career:t,extremes:r={},seasonCount:i=0,chipSeasons:a=[]}={}){if(!e)return null;let o=t||{},s=F(o.wins)??0,c=F(o.losses)??0,l=F(o.ties)??0,u=s+c+l,d=F(o.winPct)??(u?(s+l/2)/u:0),f=F(o.titles)??0,p=F(o.playoffs)??0,m=F(o.runnerUps)??0,h=a.length,g=[];g.push([`Championships`,String(f)]),g.push([`Playoff trips`,String(p)]),m&&g.push([`Runner-ups`,String(m)]),r.bestSeason&&g.push([`Best finish`,L(r.bestSeason.rank)]),r.highWeek&&g.push([`Nuclear week`,I(r.highWeek.score)]);let _=R(r.streak?.win);_&&g.push([`Win streak`,`${_} straight`]);let v=[];h&&v.push([`Chip Eater`,h>1?`${h}×`:String(a[0])]),r.worstSeason&&v.push([`Basement visit`,L(r.worstSeason.rank)]),r.lowWeek&&v.push([`Crime of a week`,I(r.lowWeek.score)]);let y=R(r.streak?.loss);y&&v.push([`Loss spiral`,`${y} straight`]),!h&&m&&v.push([`Almost had it`,`${m} runner-up${m===1?``:`s`}`]);let b={who:e.display_name||`DFL`,team:(e.team_name||``).trim(),seasons:n(F(i)??0),record:`${s}-${c}${l?`-${l}`:``}`,wins:s,losses:c,ties:l,games:u,winPct:d,points:Math.round(F(o.pointsFor)??0).toLocaleString(),avgFinish:F(o.avgFinish)==null?`—`:I(o.avgFinish),titles:f,playoffs:p,runnerUps:m,chips:h,trophyCase:g.slice(0,5),crimeScene:v.slice(0,5)};return b.verdict=Ne(b,r),b}function Ne(e,t={}){let n=F(t.streak?.loss?.run)??0,r=F(t.streak?.win?.run)??0,i=F(t.worstSeason?.rank);return e.titles>0&&e.chips>0?`Has lived at both ends of the standings. Ring on one hand, hot chip in the other.`:e.chips>=2?`Multiple trips to the basement. At this point the hot chip knows the address.`:e.titles>=3?`Dynasty credentials. Annoying as hell, but the hardware makes the argument for them.`:e.titles>=1&&e.winPct>=.55?`The shit talk has documentation: winning record, playoff damage, and a ring to point at.`:n>=6?`Once lost ${n} straight. That is not a slump; that is a subscription plan.`:i!=null&&i>=10?`Has finished ${L(i)}. The standings had to add a basement level.`:e.games>=20&&e.winPct<.4?`The résumé has seen some shit. The group chat should keep the screenshots handy.`:r>=6?`Put together ${r} straight wins once. For a while, everybody else was just schedule filler.`:e.playoffs&&!e.titles&&e.runnerUps?`Knows the route to the playoffs. Still looking for the last damn turn.`:e.winPct>=.55?`Annoyingly effective. The record gives the trash talk legal standing.`:`Dangerous enough to talk shit. Inconsistent enough that the receipts stay interesting.`}function z(e){if(!e)return``;let t=[`${e.who} — ${e.record} in ${e.seasons} DFL season${e.seasons===1?``:`s`}`];return e.titles&&t.push(`${e.titles} title${e.titles===1?``:`s`}`),e.chips&&t.push(`${e.chips}× Chip Eater`),`${t.join(` · `)}. ${e.verdict}`}function Pe(e){return pe(ue(e))}async function Fe(e){let t=Me(e);if(!t)return`none`;let n=Pe(t),r=t.who.toLowerCase().replace(/[^a-z0-9]+/g,`-`),i=await fe(n,`dfl-${r}.png`,{title:`${t.who} · DFL HQ`,text:z(t)});return i===`none`&&await oe({title:`${t.who} · DFL HQ`,text:z(t)}),i}var Ie=500,Le=x.avatar.maxPx,B=C;function V(e,t,n,r){let a=i({team_name:r.currentTeam||e.team_name||e.display_name,identity:{...e,profile_image:t}},{className:`avatar ph-team-mark`});return n?`<div class="ph-avatar">
    ${a}
    <button type="button" class="ph-photo-btn" data-photo-pick
            title="${t?`Change photo`:`Add a photo`}"
            aria-label="${t?`Change photo`:`Add a photo`}">${_(`camera`,{size:14})}</button>
    <input type="file" accept="image/png,image/jpeg,image/webp" hidden data-photo-file>
  </div>`:`<div class="ph-avatar">${a}</div>`}function Re(e){let n=[],r=e.joined_year||e.first_season;return r&&n.push(`<div><b>${t(r)}</b><small>Debut</small></div>`),`<div class="ph-record">${n.join(``)}<div data-chip-slot></div></div>`}function H(e,n){let r=n.currentTeam||e.display_name,i=[];return n.currentTeam&&e.display_name&&n.currentTeam!==e.display_name&&i.push(t(e.display_name)),n.currentTeam&&n.currentSeason&&i.push(`${t(n.currentSeason)} team`),`<div class="ph-id">
    <h1 class="profile-name">${t(r)}</h1>
    ${i.length?`<div class="ph-handle muted">${i.join(` · `)}</div>`:``}
  </div>`}function ze(e,n,r){let i=String(e.bio||``).trim();return`<section class="card profile-head accent">
    <div class="ph-top">
      ${V(e,e.profile_image,n,r)}
      ${H(e,r)}
      ${n?`<button type="button" class="btn ghost small ph-edit" data-dfl-edit>Edit</button>`:``}
    </div>
    ${ce(e)}
    ${Re(e)}
    ${i?`<p class="dfl-bio">${t(i)}</p>`:``}
    ${r.actions?`<div class="row ph-actions">${r.actions}</div>`:``}
  </section>`}function Be(e,n,r){let a=n.image===void 0?e.profile_image:n.image;return`<section class="card profile-head accent is-editing">
    <div class="ph-top">
      ${V({...e,profile_photo_source:n.source},a,!0,r)}
      ${H(e,r)}
      <button type="button" class="btn ghost small ph-edit" data-dfl-cancel>Cancel</button>
    </div>

    <fieldset class="ph-photo-choice"><legend>Profile photo</legend><div>
      ${[`sleeper`,`dfl`].map(t=>{let r=t===`dfl`?!!a:!!(e.sleeper_team_image||e.sleeper_profile_image),o=n.source===t;return`<label class="ph-photo-option${o?` is-selected`:``}${r?``:` is-unavailable`}">
          <input type="radio" name="profile-photo-source" data-photo-source="${t}" value="${t}"${o?` checked`:``}${r?``:` disabled`}>
          ${i(t===`dfl`?{...e,profile_image:a,profile_photo_source:t,sleeper_team_image:null,sleeper_profile_image:null}:{...e,profile_image:null,profile_photo_source:t})}<span>${t===`sleeper`?`Sleeper`:`DFL upload`}</span>
        </label>`}).join(``)}
    </div></fieldset>
    ${n.needsPin?`<label class="dfl-field"><span class="u-label">Profile PIN</span><input type="password" inputmode="numeric" autocomplete="off" data-photo-pin maxlength="12" aria-label="Profile PIN"><span role="alert">Enter your profile PIN to save.</span></label>`:``}
    <p class="muted tiny ph-photo-note">
      ${a?`Photo shrunk to ${Le}px. ${t(A(a))}.`:`Tap the camera to add a photo.`}

    </p>

    ${a?`<button type="button" class="linkbtn" data-photo-clear>Remove DFL photo</button>`:``}
    <div class="dfl-field">
      <label class="u-label" for="dfl-bio">About me</label>
      <textarea id="dfl-bio" data-bio maxlength="${Ie}" rows="4"
                placeholder="Bio">${t(n.bio)}</textarea>
      <span class="muted tiny"><span data-bio-count>${n.bio.length}</span>/${Ie}</span>
    </div>

    <div data-profile-identity-editor></div>

    <div class="row-end"><button type="button" class="btn" data-dfl-save>Save</button></div>
  </section>`}async function Ve(e){let t=e.sleeper_user_id?await P().catch(()=>null):null,n=t&&!t.error?N(t,e.sleeper_user_id):null,r=[];if(e.sleeper_user_id){let{data:t}=await d().from(`sleeper_leagues`).select(`season,last_place_user_id`).eq(`last_place_user_id`,e.sleeper_user_id).order(`season`);r=(t||[]).map(e=>String(e.season))}return{career:n,extremes:n,chipSeasons:r}}function He(e,t,n,r,i={}){let a=e.querySelector(`[data-dfl-host]`);if(!a)return;let o=!1,s=null,c=()=>({bio:String(t.bio||``).trim(),image:void 0,source:t.profile_photo_source!==`dfl`&&(t.sleeper_team_image||t.sleeper_profile_image)?`sleeper`:t.profile_image?`dfl`:`sleeper`,pin:null}),l=async()=>{let e=a.querySelector(`[data-profile-identity-editor]`);if(e)try{let n=await Ve(t);e.innerHTML=se(t,n.career,n.extremes,n.chipSeasons),ie(e,t,r)}catch{e.innerHTML=``}},u=()=>{a.innerHTML=o?Be(t,s,i):ze(t,n,i),o&&l(),i.onRepaint?.()};u(),a.addEventListener(`input`,e=>{if(s&&(e.target.matches(`[data-photo-pin]`)&&(s.pin=e.target.value),e.target.matches(`[data-bio]`))){s.bio=e.target.value;let t=a.querySelector(`[data-bio-count]`);t&&(t.textContent=String(s.bio.length))}}),a.addEventListener(`change`,async e=>{if(e.target.matches(`[data-photo-source]`)&&s){s.source=e.target.value;let n=s.image===void 0?t.profile_image:s.image;a.querySelector(`.ph-avatar`).outerHTML=V({...t,profile_photo_source:s.source},n,!0,i),a.querySelectorAll(`.ph-photo-option`).forEach(e=>e.classList.toggle(`is-selected`,e.querySelector(`[data-photo-source]`).value===s.source));return}if(!e.target.matches(`[data-photo-file]`))return;let n=e.target.files?.[0];if(n){if(!/^image\//.test(n.type)){v(`Pick an image file`,!0);return}if(n.size>B){v(`That image is over ${ne(B)}`,!0);return}s||=(o=!0,c());try{s.image=await k(n,`avatar`),s.source=`dfl`,u(),v(`Photo ready (${A(s.image)}) — press Save`)}catch(e){v(e.message||`Could not read that image`,!0)}}}),a.addEventListener(`click`,async e=>{if(e.target.closest(`[data-dfl-edit]`)){o=!0,s=c(),u();return}if(e.target.closest(`[data-dfl-cancel]`)){o=!1,s=null,u();return}if(e.target.closest(`[data-photo-pick]`)){a.querySelector(`[data-photo-file]`)?.click();return}if(!s)return;if(e.target.closest(`[data-photo-clear]`)){s.image=null,s.source=`sleeper`,u();return}let n=e.target.closest(`[data-dfl-save]`);if(n){n.disabled=!0;try{if(String(D())!==String(t.id))throw Error(`Your selected member changed. Reopen Profile.`);let e={...s},{verifiedPin:n,markMemberUnlocked:i}=await j(async()=>{let{verifiedPin:e,markMemberUnlocked:t}=await import(`../app-core-DuB-4V_J.js`).then(e=>e.Y);return{verifiedPin:e,markMemberUnlocked:t}},[]);if(String(D())!==String(t.id))throw Error(`Your selected member changed. Reopen Profile.`);let{data:a,error:c}=await d().rpc(`dfl_save_profile`,{p_source:e.source,p_pin:e.pin||n(t.id)||null,p_bio:e.bio,p_image:e.image===void 0||e.image===null?null:e.image,p_clear_image:e.image===null});if(c)throw c;if(String(D())!==String(t.id))return;if(!Number(a))throw Error(`Pick your name again from the top bar and retry.`);e.pin&&i?.(t.id,e.pin),v(`Profile saved`),o=!1,s=null,await b(),(await j(()=>import(`../home-core-w5PgUVST.js`).then(e=>e.vi),[])).clearAnalyzerDataCache?.(),window.dispatchEvent(new Event(`dfl:profile-updated`)),await r()}catch(e){e.code===`42501`&&s&&(s.needsPin=!0,u(),a.querySelector(`[data-photo-pin]`)?.focus()),v(e.message||`Could not save`,!0),n.disabled=!1}}})}var Ue=`[data-profile-notifications-slot]`;function We(e,n){if(!n.supported)return`<div class="card">
      <h3 class="card-heading">Notifications</h3>
      <p class="muted tiny">${t(n.reason)}</p>
    </div>`;let r=e.enabled&&!!e.subscription,i=Notification.permission===`denied`;return`<div class="card">
    <h3 class="card-heading">Notifications</h3>
    <p class="muted tiny">${r?`On for this device. League alerts reach this phone even when DFL HQ is closed.`:i?`Blocked in this browser's settings. Allow notifications for DFL HQ there, then come back.`:`Off for this device. Turn them on for trades, polls, fee reminders and commissioner notes.`}</p>
    <div class="row-end">
      ${r?`<a class="btn ghost small" href="#/notifications">Choose which ones</a>`:``}
      ${i&&!r?``:`<button type="button" class="btn ${r?`ghost`:``} small" data-profile-push="${r?`off`:`on`}">${r?`Turn off on this device`:`Enable notifications`}</button>`}
    </div>
  </div>`}async function U(e){let t=ye(),n={enabled:!1,subscription:null};if(t.supported)try{n=await xe()}catch{}e.innerHTML=We(n,t)}async function Ge(e){let t=e.querySelector(Ue);t&&(await U(t),t.addEventListener(`click`,async e=>{let n=e.target.closest(`[data-profile-push]`);if(!n)return;let r=n.dataset.profilePush===`on`;n.disabled=!0;try{r?await ve():await be(),v(r?`Notifications enabled on this device`:`Notifications turned off on this device`),await U(t)}catch(e){v(e.message||`Could not change notifications`,!0),n.disabled=!1}}))}async function W(n){let r=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`id`),i;try{i=await y()}catch(e){n.innerHTML=`<h1>Profile</h1>`+re(e)+`<div class="card"><div class="card-body muted">If the members table is missing, run
       <strong>members_schema.sql</strong> in Supabase.</div></div>`;return}let a=u(),o=r?i.find(e=>String(e.id)===String(r)):a;if(!o){n.innerHTML=`<h1>Profile</h1>${m(`No profile selected.`)}`;return}let s=a&&String(a.id)===String(o.id),[c,l,f,h,g]=await Promise.all([o.sleeper_user_id?d().from(`sleeper_standings`).select(`*`).eq(`sleeper_user_id`,o.sleeper_user_id):{data:[]},d().from(`sleeper_leagues`).select(`season, champion_user_id, runner_up_user_id`),d().from(`keepers`).select(`*`),d().from(`finance_payments`).select(`*`),o.sleeper_user_id?d().from(`sleeper_users`).select(`*`).eq(`sleeper_user_id`,o.sleeper_user_id).maybeSingle():{data:null}]),_=o.sleeper_user_id?await P().catch(()=>null):null,x=_&&!_.error?N(_,o.sleeper_user_id):null,S=_&&!_.error?ae(_,o.sleeper_user_id):[],C=_&&!_.error?le(_):null,w=o.team_name||g?.data?.team_name||``,E=(c.data||[]).sort((e,t)=>t.season-e.season),D=Ke(E,l.data||[],o.sleeper_user_id),O=x?{...o,championships:x.titles.length}:o;x&&(D.titles=x.titles.length,D.runnerUps=x.seconds.length);let k=(f.data||[]).filter(e=>String(T(e.team,i,{member_id:e.member_id})?.id)===String(o.id)),A=(h.data||[]).filter(e=>at(e.owner_name,o.display_name)||String(T(e.team_name,i,{member_id:e.member_id})?.id)===String(o.id)).sort((e,t)=>t.season-e.season),j=[ge(),Ye(o),Xe(E,l.data||[],o.sleeper_user_id,w),C?ct(S,C,i):``,Ze(k),Qe(A)].filter(Boolean);n.innerHTML=`
    <div id="profile-wrap">
      <div data-dfl-host></div>
      ${o.notes?`<div class="card"><h3 class="card-heading">Notes</h3>
                          <div class="card-body">${t(o.notes)}</div></div>`:``}
      ${qe(D,E.length,!!x)}
      ${x?ot(x):``}
      ${x&&C?st(x,C,w):``}
      ${rt(i,o)}
      ${j.length?`<h2 class="section-title">Record &amp; reference</h2>`:``}
      ${j.join(``)}
      ${s?`<details class="profile-settings" id="profile-settings"><summary><span><small>YOUR PROFILE</small><strong>Settings &amp; privacy</strong></span><em>Golf name, appearance, notifications and access</em></summary><div class="profile-settings-body">${$e(o)}${tt()}<div data-profile-notifications-slot></div><div data-profile-privacy-slot></div><div class="profile-account-actions"><button type="button" class="btn ghost small" id="switch-member">Sign out / Switch</button></div></div></details>`:``}
    </div>
  `,s&&Ge(n),He(n,O,s,()=>W(n),{currentTeam:w,currentSeason:g?.data?.current_season,actions:s?``:`<a class="btn ghost small" href="#/profile">Back to my profile</a>`,onRepaint:()=>{e(n)}}),n.querySelectorAll(`[data-share-rivalry-owner]`).forEach(e=>e.addEventListener(`click`,()=>{let t=S.find(t=>String(t.user)===e.dataset.shareRivalryOwner);if(!t||!C)return;let n=_e({left:C(o.sleeper_user_id).label,right:C(t.user).label,series:t});Promise.resolve(me(n)).then(e=>{e===`failed`&&v(`Could not share the rivalry stats`,!0)})})),n.querySelector(`[data-share-profile]`)?.addEventListener(`click`,async e=>{let t=e.currentTarget;t.disabled=!0;try{await Fe({member:o,career:D,extremes:x||{},seasonCount:E.length,chipSeasons:(n.querySelector(`[data-chip-eaters="badge"]`)?.title||``).split(`,`).map(e=>e.trim()).filter(Boolean)})}catch(e){v(e?.message||`Could not build that card`,!0)}finally{t.disabled=!1}}),s&&(nt(n),et(n,o)),he(n,o.id),p(n.querySelector(`#profile-wrap`),async()=>{await b(),W(n)}),n.addEventListener(`click`,e=>{e.target.closest(`#switch-member`)&&window.dispatchEvent(new CustomEvent(`dfl:pick-member`,{detail:{forgetMemberId:o.id}}))})}function G(e,t,n){return n==null?[]:e.filter(e=>e[t]!=null&&e[t]===n)}function Ke(e,t,n){let r=q(e,`wins`),i=q(e,`losses`),a=q(e,`ties`),o=r+i+a,s=e.filter(e=>e.rank!=null);return{wins:r,losses:i,ties:a,winPct:o?(r+a/2)/o:0,pointsFor:q(e,`points_for`),avgFinish:s.length?s.reduce((e,t)=>e+t.rank,0)/s.length:null,playoffs:e.filter(e=>e.made_playoffs).length,titles:G(t,`champion_user_id`,n).length,runnerUps:G(t,`runner_up_user_id`,n).length}}function qe(e,t,n=!1){return t?`
    <section class="card profile-career-card">
      <div class="card-title-row">
        <div class="card-title">Career</div>
        <button type="button" class="btn ghost small" data-share-profile>Share card</button>
      </div>
      <div class="career-overview">
        <div class="career-record">
          <span>All-time record</span>
          <strong>${e.wins}<i>–</i>${e.losses}${e.ties?`<i>–</i>${e.ties}`:``}</strong>
          <small>${t} season${t===1?``:`s`} · ${(e.winPct*100).toFixed(1)}% win rate</small>
        </div>
        <div class="career-outcomes${n?` is-playoffs`:``}" aria-label="Career accomplishments">
          ${n?``:`<div><strong>${e.titles}</strong><span>Titles</span></div><div><strong>${e.runnerUps}</strong><span>Runner-up</span></div>`}
          <div><strong>${e.playoffs}</strong><span>Playoffs</span></div>
        </div>
      </div>
      <dl class="career-support">
        <div><dt>Points scored</dt><dd>${Math.round(e.pointsFor).toLocaleString()}</dd></div>
        <div><dt>Average finish</dt><dd>${e.avgFinish?e.avgFinish.toFixed(1):`—`}</dd></div>
      </dl>
    </section>`:`<div class="card"><div class="card-title">Career</div>${m(`No Sleeper history linked.`)}</div>`}var Je=5;function Ye(e){let n=(e.awards||``).split(`
`).map(e=>e.trim()).filter(Boolean);if(!n.length)return``;let r=n.length>=Je;return`
    <div class="card" data-collapse="profile-awards" data-collapse-title="Awards"
         data-collapse-badge="${n.length}"${r?` data-collapse-default="folded"`:``}>
      <ul class="tidy">${n.map(e=>`<li>${t(e)}</li>`).join(``)}</ul>
    </div>`}function Xe(e,n,r,i){if(!e.length)return``;let a=new Set(G(n,`champion_user_id`,r).map(e=>e.season)),o=new Set(G(n,`runner_up_user_id`,r).map(e=>e.season));return`
    <div class="card" data-collapse="profile-history" data-collapse-default="folded"
         data-collapse-title="League history"
         data-collapse-badge="${e.length} season${e.length===1?``:`s`}">
      <div class="tblwrap">
        <table class="tbl">
          <thead><tr>
            <th>Season</th><th>Team</th><th>Record</th>
            <th class="num">Points</th><th>Finish</th>
          </tr></thead>
          <tbody>
            ${e.map(e=>`
              <tr>
                <td>${t(e.season)}</td>
                <td class="muted">${t(i||e.team_name||`—`)}</td>
                <td>${e.wins}-${e.losses}${e.ties?`-`+e.ties:``}</td>
                <td class="num">${Math.round(e.points_for).toLocaleString()}</td>
                <td>
                  ${e.rank??`—`}
                  ${a.has(e.season)?`<span class="pill green">champion</span>`:``}
                  ${o.has(e.season)?`<span class="pill">runner up</span>`:``}
                  ${!a.has(e.season)&&e.made_playoffs?`<span class="pill grey">playoffs</span>`:``}
                </td>
              </tr>`).join(``)}
          </tbody>
        </table>
      </div>
    </div>`}function Ze(e){if(!e.length)return``;let n=[...g(e,`year`).entries()].sort((e,t)=>t[0]-e[0]);return`
    <div class="card" data-collapse="profile-keepers" data-collapse-default="folded"
         data-collapse-title="Keepers" data-collapse-badge="${e.length}">
      ${n.map(([e,n])=>`
        <div class="subcard">
          <strong>${t(e)}</strong>
          <ul class="tidy">
            ${n.map(e=>`<li>${t(e.player)}${e.round_cost==null?``:` <span class="muted">— round ${t(e.round_cost)}</span>`}</li>`).join(``)}
          </ul>
        </div>`).join(``)}
    </div>`}function Qe(e){if(!e.length)return``;let n=e.filter(e=>Number(e.amount_paid||0)<Number(e.amount_due||0)).length;return`
    <div class="card" data-collapse="profile-dues" data-collapse-default="folded"
         data-collapse-title="Financial status"
         data-collapse-badge="${n?`${n} due`:`Settled`}">
      <div class="tblwrap">
        <table class="tbl">
          <thead><tr><th>Season</th><th class="num">Due</th><th class="num">Paid</th><th>Status</th></tr></thead>
          <tbody>
            ${e.map(e=>{let n=Number(e.amount_due||0),r=Number(e.amount_paid||0),i=r>=n&&n>0?[`Paid`,`green`]:r>0?[`Partial`,`warn`]:[`Unpaid`,`red`];return`
                <tr>
                  <td>${t(e.season)}</td>
                  <td class="num">${l(n)}</td>
                  <td class="num">${l(r)}</td>
                  <td><span class="pill ${i[1]}">${i[0]}</span></td>
                </tr>`}).join(``)}
          </tbody>
        </table>
      </div>
    </div>`}function $e(e){let n=String(e.golf_name||``).trim();return`
    <div class="card">
      <div class="card-title">Your golf name</div>
      <p class="muted tiny">What the scorecards, the leaderboard and the shared
        cards call you. Your DFL name, your Sleeper account and all of your
        fantasy history are untouched.</p>
      <form class="golfname-form" data-golfname>
        <label for="golf-name-input">Golf name</label>
        <div class="golfname-row">
          <input id="golf-name-input" name="golfname" type="text" maxlength="40"
                 autocomplete="off" placeholder="${t(e.display_name)}" value="${t(n)}">
          <button class="btn small" type="submit">Save</button>
        </div>
        <p class="muted tiny">Leave it blank to go back to <strong>${t(e.display_name)}</strong>.</p>
      </form>
    </div>`}function et(e,t){let n=e.querySelector(`[data-golfname]`);n&&n.addEventListener(`submit`,async t=>{t.preventDefault();let r=n.golfname.value.trim(),i=n.querySelector(`button[type=submit]`);i.disabled=!0;try{let{data:t,error:n}=await d().rpc(`dfl_set_golf_name`,{p_name:r});if(n)throw n;if(!t)throw Error(`Pick your name in the top right first.`);await b().catch(()=>{}),v(r?`Golf calls you ${r}`:`Back to your DFL name`),W(e)}catch(e){v(/function|does not exist/i.test(e.message||``)?`Run golf_identity_schema.sql in Supabase`:e.message||`Could not save that name`,!0),i.disabled=!1}})}function K(){let e=f();return e===`system`?`Following your phone, which is ${r(S())} right now.`:h(e)?`${r(e)} colours, on a dark palette.`:`Always ${r(e)} on this device.`}function tt(){let e=f();return`
    <div class="card">
      <h3 class="card-heading">Appearance</h3>
      <div class="modebar" id="mode-pick">
        ${ee().map(n=>`
          <button type="button" class="mode-opt ${n.id===e?`is-on`:``}"
                  data-mode-pick="${n.id}" aria-pressed="${n.id===e}">${t(n.name)}</button>`).join(``)}
      </div>
      <p class="muted tiny" id="mode-note">${t(K())}</p>
      ${h(e)?`<p class="muted tiny">Wearing ${t(r(e))} colours.
        Change that with your favourite club at the top of this page.</p>`:``}
      ${O()}
    </div>`}function nt(e){let t=e.querySelector(`#mode-pick`)?.closest(`.card`);t&&(t.addEventListener(`click`,n=>{let r=n.target.closest(`[data-mode-pick]`);if(!r)return;let i=r.dataset.modePick;a(i);let o=f();t.querySelectorAll(`[data-mode-pick]`).forEach(e=>{let t=e.dataset.modePick===o;e.classList.contains(`tt-mine`)||(e.classList.toggle(`is-on`,t),e.hasAttribute(`aria-checked`)?e.setAttribute(`aria-checked`,String(t)):e.setAttribute(`aria-pressed`,String(t)))});let s=e.querySelector(`#mode-note`);s&&(s.textContent=K())}),w(t))}function rt(e,n){let r=e.filter(e=>e.id!==n.id);return r.length?`
    <nav class="profile-member-switch" aria-label="Browse member profiles">
      <div class="profile-member-switch-head"><strong>Browse members</strong><small>${r.length} profiles</small></div>
      <div class="chiprow">
        ${r.map(e=>`<a class="chip" href="#/profile?id=${e.id}">${t(e.display_name)}</a>`).join(``)}
      </div>
    </nav>`:``}var it=/^(—|-|n\/a|)$/i;function q(e,t){return e.reduce((e,n)=>e+Number(n[t]||0),0)}function at(e,t){return!!e&&!!t&&String(e).trim().toLowerCase()===String(t).trim().toLowerCase()}function ot(e){return!e.titles.length&&!e.seconds.length?``:`
    <section class="cabinet" aria-label="Trophy cabinet">
      ${e.titles.length?`
        <div class="cab-row">
          <svg class="ico-sm" aria-hidden="true"><use href="#i-trophy"></use></svg>
          <b class="cab-n">${e.titles.length}</b>
          <span class="cab-l">${e.titles.length===1?`Championship`:`Championships`}</span>
          <span class="cab-years">${e.titles.map(e=>`<span class="cab-year">${t(e)}</span>`).join(``)}</span>
        </div>`:``}
      ${e.seconds.length?`
        <div class="cab-row is-second">
          <svg class="ico-sm" aria-hidden="true"><use href="#i-medal"></use></svg>
          <b class="cab-n">${e.seconds.length}</b>
          <span class="cab-l">Runner-up</span>
          <span class="cab-years">${e.seconds.map(e=>`<span class="cab-year">${t(e)}</span>`).join(``)}</span>
        </div>`:``}
    </section>`}function st(e,t,n){let r={seasons:[],scoring:[],streaks:[]},i=e=>String(n||e.team_name||``).trim();e.bestSeason&&r.seasons.push(J(`Best season`,Y(e.bestSeason.rank),i(e.bestSeason),`${e.bestSeason.season} · ${e.bestSeason.wins}-${e.bestSeason.losses}${e.bestSeason.ties?`-`+e.bestSeason.ties:``}`)),e.worstSeason&&e.bestSeason&&e.worstSeason.season!==e.bestSeason.season&&r.seasons.push(J(`Worst season`,Y(e.worstSeason.rank),i(e.worstSeason),`${e.worstSeason.season} · ${e.worstSeason.wins}-${e.worstSeason.losses}${e.worstSeason.ties?`-`+e.worstSeason.ties:``}`)),e.highWeek&&r.scoring.push(J(`Highest week`,e.highWeek.score.toFixed(2),``,`${e.highWeek.season} · Week ${e.highWeek.week}`)),e.lowWeek&&e.lowWeek!==e.highWeek&&r.scoring.push(J(`Lowest week`,e.lowWeek.score.toFixed(2),``,`${e.lowWeek.season} · Week ${e.lowWeek.week}`)),e.streak.win&&e.streak.win.run>=3&&r.streaks.push(J(`Longest win streak`,`${e.streak.win.run} weeks`,``,M(e.streak.win.from,e.streak.win.to))),e.streak.loss&&e.streak.loss.run>=3&&r.streaks.push(J(`Longest slide`,`${e.streak.loss.run} weeks`,``,M(e.streak.loss.from,e.streak.loss.to)));let a=[[`Seasons`,r.seasons],[`Scoring`,r.scoring],[`Streaks`,r.streaks]].filter(([,e])=>e.length);return a.length?`
    <h2 class="section-title">Career highlights</h2>
    <section class="card career-highlights">
      ${a.map(([e,t])=>`<div class="career-highlight-group"><h3>${e}</h3>${t.join(``)}</div>`).join(``)}
    </section>`:``}function J(e,n,r,i){let a=[i,r].filter(Boolean).join(` · `);return`
    <div class="career-moment">
      <span><b>${t(e)}</b>${a?`<small>${t(a)}</small>`:``}</span>
      <strong class="${it.test(String(n??``).trim())?`is-empty`:``}">${t(n)}</strong>
    </div>`}function Y(e){if(e==null)return`—`;let t=e%100;return t>=11&&t<=13?`${e}th`:e+([`th`,`st`,`nd`,`rd`][e%10]||`th`)}function ct(e,n,r){if(!e.length)return``;let i=new Map(r.map(e=>[e.sleeper_user_id,e]));return`
    <div class="card" data-collapse="profile-h2h" data-collapse-default="folded"
         data-collapse-title="Head to head"
         data-collapse-badge="${e.length} opponent${e.length===1?``:`s`}">
      <div class="tblwrap">
        <table class="tbl">
          <thead><tr>
            <th>Opponent</th><th>Record</th><th>Point edge</th><th class="num">Met</th><th>Last</th>
          </tr></thead>
          <tbody>
            ${e.map(e=>{let r=n(e.user),a=i.get(e.user),s=e.meetings>=8&&e.wins===e.losses,c=e.meetings>=5&&e.wins===0;return`
                <tr>
                  <td class="profile-rival-team">
                    ${a?`<a href="#/profile?id=${a.id}">${o({team_name:r.label,ownerName:a.display_name,identity:a},{meta:e.streak?`${e.streak.won?`Won`:`Lost`} last ${e.streak.count}`:`Series history`,compact:!0})}</a>`:t(r.label)}
                    ${s?`<span class="pill warn tiny">dead level</span>`:``}
                    ${c?`<span class="pill red tiny">never beaten them</span>`:``}
                    <button type="button" class="btn ghost small" data-share-rivalry-owner="${t(e.user)}" aria-label="Share rivalry stats against ${t(r.label)}">Share rivalry stats</button>
                  </td>
                  <td>${e.wins}-${e.losses}${e.ties?`-`+e.ties:``}</td>
                  <td class="${e.differential>0?`good`:e.differential<0?`bad`:`muted`}">${e.differential>0?`+`:``}${e.differential.toFixed(1)}<small class="rival-avg">${e.averageMargin>0?`+`:``}${e.averageMargin.toFixed(1)}/game</small></td>
                  <td class="num">${e.meetings}</td>
                  <td class="muted tiny">${e.last?`${e.last.season} Wk ${e.last.week} · ${e.last.won?`won`:`lost`} ${e.last.mine.toFixed(1)}–${e.last.theirs.toFixed(1)}`:`—`}</td>
                </tr>`}).join(``)}
          </tbody>
        </table>
      </div>
      <div class="card-meta">Every meeting on record, ${t(te)} onward.</div>
    </div>`}var X=e=>E(e),Z=(e,t=null,n)=>c(e,t,n),lt=e=>s(e),Q=(e,t,n=!0)=>`<input id="${e}" name="${t}" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" minlength="4" autocomplete="one-time-code" autocapitalize="off" spellcheck="false" style="-webkit-text-security:disc" ${n?`required`:``}>`;async function ut(){let e=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`id`),t=await y(),n=u();return e?t.find(t=>String(t.id)===String(e)):n}async function dt(e){let{data:t,error:n}=await d().rpc(`profile_lock_status`,{target_member_id:Number(e)});if(n)throw n;return!!t}function ft(e){let t=String(e?.code||``),n=String(e?.message||``).toLowerCase();return t===`PGRST202`||t===`42883`||n.includes(`profile_lock_status`)&&n.includes(`not find`)}function pt(e,n,{statusUnknown:r=!1}={}){e.innerHTML=`<div id="profile-lock-gate"><div class="pin-panel"><span class="pin-mark">${_(`lock`,{size:24})}</span><h1>${r?`Unlock profile`:`Profile locked`}</h1><p class="muted">${r?`We couldn’t confirm the lock after changing views. Enter your PIN or try the check again.`:`${t(n.display_name)} keeps this one behind a PIN.`}</p><form id="profile-unlock-form" autocomplete="off"><label for="profile-unlock-pin">Profile PIN</label>${Q(`profile-unlock-pin`,`dfl-profile-unlock`).replace(`<input `,`<input class="pin-input" `)}<label class="access-trust"><input type="checkbox" data-trust-device><span><strong>Stay unlocked on this device</strong><small>Skip this PIN on this browser until you switch profiles. Use only on your own device.</small></span></label><div class="row-end"><a class="btn ghost" href="#/home">Back</a>${r?`<button class="btn ghost" type="button" id="profile-lock-retry">Retry</button>`:``}<button class="btn" type="submit">Unlock profile</button></div></form><p class="muted tiny pin-note">Forgot it? A DFL Owner can reset the lock, but nobody can read the PIN.</p></div></div>`;let i=e.querySelector(`#profile-unlock-form`),a=e.querySelector(`#profile-unlock-pin`);a?.addEventListener(`input`,()=>{a.value=a.value.replace(/\D/g,``).slice(0,6)}),e.querySelector(`#profile-lock-retry`)?.addEventListener(`click`,()=>$(e)),setTimeout(()=>a?.focus(),0),i?.addEventListener(`submit`,async t=>{t.preventDefault();let r=i.querySelector(`button[type=submit]`),o=!!i.querySelector(`[data-trust-device]`)?.checked;r.disabled=!0;try{let{data:t,error:r}=await d().rpc(`profile_verify_pin`,{target_member_id:Number(n.id),attempted_pin:a.value});if(r)throw r;if(t!==!0)throw Error(`Wrong profile PIN`);Z(n.id,a.value,{rememberDevice:o}),v(o?`Profile unlocked on this device`:`Profile unlocked`),$(e)}catch(e){v(e.message||`Could not unlock profile`,!0),r.disabled=!1,a.select()}})}function mt(e,t,n){return n?`<div class="card" data-profile-lock-settings><div class="card-title">Profile lock</div><p class="muted tiny">Optional 4–6 digit PIN for using DFL HQ as you. You can trust your personal device when you unlock.</p><form id="profile-lock-form" autocomplete="off">${t?`<label for="profile-current-pin">Current PIN</label>${Q(`profile-current-pin`,`dfl-current-pin`)}`:``}<label for="profile-new-pin">${t?`New PIN`:`Choose a PIN`}</label>${Q(`profile-new-pin`,`dfl-new-pin`)}<div class="row-end">${t?`<button type="button" class="btn danger ghost" id="profile-disable-lock">Turn lock off</button>`:``}<button type="submit" class="btn">${t?`Change PIN`:`Turn lock on`}</button></div></form></div>`:`<div class="card note"><div class="card-title">Profile lock</div><div class="card-body muted">Profile PIN setup is ready in the app. Run <strong>profile_lock_schema.sql</strong> in Supabase to turn it on.</div></div>`}function ht(e,t,n){let r=e.querySelector(`[data-profile-lock-settings]`);if(!r)return;r.querySelectorAll(`input[inputmode="numeric"]`).forEach(e=>e.addEventListener(`input`,()=>{e.value=e.value.replace(/\D/g,``).slice(0,6)}));let i=r.querySelector(`#profile-lock-form`);i?.addEventListener(`submit`,async a=>{a.preventDefault();let o=r.querySelector(`#profile-current-pin`)?.value||null,s=r.querySelector(`#profile-new-pin`)?.value||``,c=i.querySelector(`button[type=submit]`);c.disabled=!0;try{let{error:r}=await d().rpc(`profile_set_pin`,{new_pin:s,current_pin:o});if(r)throw r;Z(t.id,s),v(n?`Profile PIN changed`:`Profile lock turned on`),$(e)}catch(e){v(e.message||`Could not save profile PIN`,!0),c.disabled=!1}}),r.querySelector(`#profile-disable-lock`)?.addEventListener(`click`,async()=>{let n=r.querySelector(`#profile-current-pin`)?.value||``;if(!n){v(`Enter your current PIN first`,!0);return}if(confirm(`Turn off your Profile PIN?`))try{let{error:r}=await d().rpc(`profile_disable_pin`,{current_pin:n});if(r)throw r;lt(t.id),v(`Profile lock turned off`),$(e)}catch(e){v(e.message||`Could not turn off profile lock`,!0)}})}async function $(e){let n;try{n=await ut()}catch(n){e.innerHTML=`<h1>Profile</h1><div class="card"><div class="card-body">${t(n.message||`Could not load member`)}</div></div>`;return}if(!n)return W(e);let r=!1,i=!0;try{r=await dt(n.id)}catch(t){if(ft(t))i=!1;else if(!X(n.id)){pt(e,n,{statusUnknown:!0});return}}if(r&&!X(n.id)){pt(e,n);return}await W(e);let a=u();if(!(a&&String(a.id)===String(n.id)))return;let o=e.querySelector(`[data-profile-privacy-slot]`);o&&(o.innerHTML=mt(n,r,i),i&&ht(e,n,r))}export{$ as render};