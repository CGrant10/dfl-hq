import{$t as e,An as t,Ar as n,At as r,B as i,Dr as a,Er as o,Et as s,Hr as c,Jt as l,Kt as u,Qr as d,St as f,Tt as p,Ur as m,Vr as h,X as g,Y as _,Yr as v,Yt as y,Zt as b,bt as x,ft as S,i as C,in as w,kr as T,kt as E,q as D,qr as ee,t as O,tt as te,vt as k,wr as A,wt as j,xt as ne,yt as re}from"../app-core-DgzbbGsu.js";import{At as M,Bt as N,G as ie,Nt as ae,Pt as P,Rt as oe,T as se,U as ce,W as le,k as ue,v as de,w as fe,x as pe}from"../home-core-04C59DMe.js";import{t as me}from"../fact-share-B5L40-W1.js";import{d as he,i as ge,t as _e}from"../rivalry-story-model-C8QsQSVO.js";import{a as ve,l as ye,r as be,u as xe}from"../notifications-BdgJeQZR.js";var{BG:Se,CARD:Ce,LINE:we,INK:Te,MUTED:Ee,GOLD:De,ACCENT:Oe,OK:ke,BRAND_RED:Ae,BRAND_YELLOW:je}=de,F=e=>Number.isFinite(Number(e))?Number(e):null,I=e=>F(e)==null?`—`:F(e).toFixed(1);function L(e){let t=F(e);if(t==null)return`—`;let n=[`th`,`st`,`nd`,`rd`],r=t%100;return t+(n[(r-20)%10]||n[r]||n[0])}function Me(e){let t=F(e?.run);return t&&t>0?String(t):null}function Ne({member:e,career:t,extremes:n={},seasonCount:r=0,chipSeasons:i=[]}={}){if(!e)return null;let a=t||{},s=F(a.wins)??0,c=F(a.losses)??0,l=F(a.ties)??0,u=s+c+l,d=F(a.winPct)??(u?(s+l/2)/u:0),f=F(a.titles)??0,p=F(a.playoffs)??0,m=F(a.runnerUps)??0,h=i.length,g=[];g.push([`Championships`,String(f)]),g.push([`Playoff trips`,String(p)]),m&&g.push([`Runner-ups`,String(m)]),n.bestSeason&&g.push([`Best finish`,L(n.bestSeason.rank)]),n.highWeek&&g.push([`Nuclear week`,I(n.highWeek.score)]);let _=Me(n.streak?.win);_&&g.push([`Win streak`,`${_} straight`]);let v=[];h&&v.push([`Chip Eater`,h>1?`${h}×`:String(i[0])]),n.worstSeason&&v.push([`Basement visit`,L(n.worstSeason.rank)]),n.lowWeek&&v.push([`Crime of a week`,I(n.lowWeek.score)]);let y=Me(n.streak?.loss);y&&v.push([`Loss spiral`,`${y} straight`]),!h&&m&&v.push([`Almost had it`,`${m} runner-up${m===1?``:`s`}`]);let b={who:e.display_name||`DFL`,team:(e.team_name||``).trim(),seasons:o(F(r)??0),record:`${s}-${c}${l?`-${l}`:``}`,wins:s,losses:c,ties:l,games:u,winPct:d,points:Math.round(F(a.pointsFor)??0).toLocaleString(),avgFinish:F(a.avgFinish)==null?`—`:I(a.avgFinish),titles:f,playoffs:p,runnerUps:m,chips:h,trophyCase:g.slice(0,5),crimeScene:v.slice(0,5)};return b.verdict=Pe(b,n),b}function Pe(e,t={}){let n=F(t.streak?.loss?.run)??0,r=F(t.streak?.win?.run)??0,i=F(t.worstSeason?.rank);return e.titles>0&&e.chips>0?`Has lived at both ends of the standings. Ring on one hand, hot chip in the other.`:e.chips>=2?`Multiple trips to the basement. At this point the hot chip knows the address.`:e.titles>=3?`Dynasty credentials. Annoying as hell, but the hardware makes the argument for them.`:e.titles>=1&&e.winPct>=.55?`The shit talk has documentation: winning record, playoff damage, and a ring to point at.`:n>=6?`Once lost ${n} straight. That is not a slump; that is a subscription plan.`:i!=null&&i>=10?`Has finished ${L(i)}. The standings had to add a basement level.`:e.games>=20&&e.winPct<.4?`The résumé has seen some shit. The group chat should keep the screenshots handy.`:r>=6?`Put together ${r} straight wins once. For a while, everybody else was just schedule filler.`:e.playoffs&&!e.titles&&e.runnerUps?`Knows the route to the playoffs. Still looking for the last damn turn.`:e.winPct>=.55?`Annoyingly effective. The record gives the trash talk legal standing.`:`Dangerous enough to talk shit. Inconsistent enough that the receipts stay interesting.`}function R(e){if(!e)return``;let t=[`${e.who} — ${e.record} in ${e.seasons} DFL season${e.seasons===1?``:`s`}`];return e.titles&&t.push(`${e.titles} title${e.titles===1?``:`s`}`),e.chips&&t.push(`${e.chips}× Chip Eater`),`${t.join(` · `)}. ${e.verdict}`}function Fe(e){return pe(ue(e))}async function Ie(e){let t=Ne(e);if(!t)return`none`;let n=Fe(t),r=t.who.toLowerCase().replace(/[^a-z0-9]+/g,`-`),i=await fe(n,`dfl-${r}.png`,{title:`${t.who} · DFL HQ`,text:R(t)});return i===`none`&&await se({title:`${t.who} · DFL HQ`,text:R(t)}),i}var z=500,Le=re.avatar.maxPx,B=k;function V(e,t,r,i){let a=n({team_name:i.currentTeam||e.team_name||e.display_name,identity:{...e,profile_image:t}},{className:`avatar ph-team-mark`});return r?`<div class="ph-avatar">
    ${a}
    <button type="button" class="ph-photo-btn" data-photo-pick
            title="${t?`Change photo`:`Add a photo`}"
            aria-label="${t?`Change photo`:`Add a photo`}">${u(`camera`,{size:14})}</button>
    <input type="file" accept="image/png,image/jpeg,image/webp" hidden data-photo-file>
  </div>`:`<div class="ph-avatar">${a}</div>`}function Re(e){let t=[],n=e.joined_year||e.first_season;return n&&t.push(`<div><b>${m(n)}</b><small>Debut</small></div>`),`<div class="ph-record">${t.join(``)}<div data-chip-slot></div></div>`}function H(e,t){let n=t.currentTeam||e.display_name,r=[];return t.currentTeam&&e.display_name&&t.currentTeam!==e.display_name&&r.push(m(e.display_name)),t.currentTeam&&t.currentSeason&&r.push(`${m(t.currentSeason)} team`),`<div class="ph-id">
    <h1 class="profile-name">${m(n)}</h1>
    ${r.length?`<div class="ph-handle muted">${r.join(` · `)}</div>`:``}
  </div>`}function ze(e,t,n){let r=String(e.bio||``).trim();return`<section class="card profile-head accent">
    <div class="ph-top">
      ${V(e,e.profile_image,t,n)}
      ${H(e,n)}
      ${t?`<button type="button" class="btn ghost small ph-edit" data-dfl-edit>Edit</button>`:``}
    </div>
    ${le(e)}
    ${Re(e)}
    ${r?`<p class="dfl-bio">${m(r)}</p>`:``}
    ${n.actions?`<div class="row ph-actions">${n.actions}</div>`:``}
  </section>`}function Be(e,t,r){let i=t.image===void 0?e.profile_image:t.image;return`<section class="card profile-head accent is-editing">
    <div class="ph-top">
      ${V({...e,profile_photo_source:t.source},i,!0,r)}
      ${H(e,r)}
      <button type="button" class="btn ghost small ph-edit" data-dfl-cancel>Cancel</button>
    </div>

    <fieldset class="ph-photo-choice"><legend>Profile photo</legend><div>
      ${[`sleeper`,`dfl`].map(r=>{let a=r===`dfl`?!!i:!!(e.sleeper_team_image||e.sleeper_profile_image),o=t.source===r;return`<label class="ph-photo-option${o?` is-selected`:``}${a?``:` is-unavailable`}">
          <input type="radio" name="profile-photo-source" data-photo-source="${r}" value="${r}"${o?` checked`:``}${a?``:` disabled`}>
          ${n(r===`dfl`?{...e,profile_image:i,profile_photo_source:r,sleeper_team_image:null,sleeper_profile_image:null}:{...e,profile_image:null,profile_photo_source:r})}<span>${r===`sleeper`?`Sleeper`:`DFL upload`}</span>
        </label>`}).join(``)}
    </div></fieldset>
    ${t.needsPin?`<label class="dfl-field"><span class="u-label">Profile PIN</span><input type="password" inputmode="numeric" autocomplete="off" data-photo-pin maxlength="12" aria-label="Profile PIN"><span role="alert">Enter your profile PIN to save.</span></label>`:``}
    <p class="muted tiny ph-photo-note">
      ${i?`Photo shrunk to ${Le}px. ${m(x(i))}.`:`Tap the camera to add a photo.`}

    </p>

    ${i?`<button type="button" class="linkbtn" data-photo-clear>Remove DFL photo</button>`:``}
    <div class="dfl-field">
      <label class="u-label" for="dfl-bio">About me</label>
      <textarea id="dfl-bio" data-bio maxlength="${z}" rows="4"
                placeholder="Bio">${m(t.bio)}</textarea>
      <span class="muted tiny"><span data-bio-count>${t.bio.length}</span>/${z}</span>
    </div>

    <div data-profile-identity-editor></div>

    <div class="row-end"><button type="button" class="btn" data-dfl-save>Save</button></div>
  </section>`}async function Ve(e){let n=e.sleeper_user_id?await P().catch(()=>null):null,r=n&&!n.error?M(n,e.sleeper_user_id):null,i=[];if(e.sleeper_user_id){let{data:n}=await t().from(`sleeper_leagues`).select(`season,last_place_user_id`).eq(`last_place_user_id`,e.sleeper_user_id).order(`season`);i=(n||[]).map(e=>String(e.season))}return{career:r,extremes:r,chipSeasons:i}}function He(n,r,i,o,s={}){let c=n.querySelector(`[data-dfl-host]`);if(!c)return;let l=!1,u=null,f=()=>({bio:String(r.bio||``).trim(),image:void 0,source:r.profile_photo_source!==`dfl`&&(r.sleeper_team_image||r.sleeper_profile_image)?`sleeper`:r.profile_image?`dfl`:`sleeper`,pin:null}),p=async()=>{let e=c.querySelector(`[data-profile-identity-editor]`);if(e)try{let t=await Ve(r);e.innerHTML=ce(r,t.career,t.extremes,t.chipSeasons),ie(e,r,o)}catch{e.innerHTML=``}},m=()=>{c.innerHTML=l?Be(r,u,s):ze(r,i,s),l&&p(),s.onRepaint?.()};m(),c.addEventListener(`input`,e=>{if(u&&(e.target.matches(`[data-photo-pin]`)&&(u.pin=e.target.value),e.target.matches(`[data-bio]`))){u.bio=e.target.value;let t=c.querySelector(`[data-bio-count]`);t&&(t.textContent=String(u.bio.length))}}),c.addEventListener(`change`,async e=>{if(e.target.matches(`[data-photo-source]`)&&u){u.source=e.target.value;let t=u.image===void 0?r.profile_image:u.image;c.querySelector(`.ph-avatar`).outerHTML=V({...r,profile_photo_source:u.source},t,!0,s),c.querySelectorAll(`.ph-photo-option`).forEach(e=>e.classList.toggle(`is-selected`,e.querySelector(`[data-photo-source]`).value===u.source));return}if(!e.target.matches(`[data-photo-file]`))return;let t=e.target.files?.[0];if(t){if(!/^image\//.test(t.type)){d(`Pick an image file`,!0);return}if(t.size>B){d(`That image is over ${ne(B)}`,!0);return}u||=(l=!0,f());try{u.image=await S(t,`avatar`),u.source=`dfl`,m(),d(`Photo ready (${x(u.image)}) — press Save`)}catch(e){d(e.message||`Could not read that image`,!0)}}}),c.addEventListener(`click`,async n=>{if(n.target.closest(`[data-dfl-edit]`)){l=!0,u=f(),m();return}if(n.target.closest(`[data-dfl-cancel]`)){l=!1,u=null,m();return}if(n.target.closest(`[data-photo-pick]`)){c.querySelector(`[data-photo-file]`)?.click();return}if(!u)return;if(n.target.closest(`[data-photo-clear]`)){u.image=null,u.source=`sleeper`,m();return}let i=n.target.closest(`[data-dfl-save]`);if(i){i.disabled=!0;try{if(String(y())!==String(r.id))throw Error(`Your selected member changed. Reopen Profile.`);let n={...u},{verifiedPin:i,markMemberUnlocked:s}=await a(async()=>{let{verifiedPin:e,markMemberUnlocked:t}=await import(`../app-core-DgzbbGsu.js`).then(e=>e.Z);return{verifiedPin:e,markMemberUnlocked:t}},[]);if(String(y())!==String(r.id))throw Error(`Your selected member changed. Reopen Profile.`);let{data:c,error:f}=await t().rpc(`dfl_save_profile`,{p_source:n.source,p_pin:n.pin||i(r.id)||null,p_bio:n.bio,p_image:n.image===void 0||n.image===null?null:n.image,p_clear_image:n.image===null});if(f)throw f;if(String(y())!==String(r.id))return;if(!Number(c))throw Error(`Pick your name again from the top bar and retry.`);n.pin&&s?.(r.id,n.pin),d(`Profile saved`),l=!1,u=null,await e(),(await a(()=>import(`../home-core-04C59DMe.js`).then(e=>e.Qr),[])).clearAnalyzerDataCache?.(),window.dispatchEvent(new Event(`dfl:profile-updated`)),await o()}catch(e){e.code===`42501`&&u&&(u.needsPin=!0,m(),c.querySelector(`[data-photo-pin]`)?.focus()),d(e.message||`Could not save`,!0),i.disabled=!1}}})}var Ue=`[data-profile-notifications-slot]`;function We(e,t){if(!t.supported)return`<div class="card">
      <h3 class="card-heading">Notifications</h3>
      <p class="muted tiny">${m(t.reason)}</p>
    </div>`;let n=e.enabled&&!!e.subscription,r=Notification.permission===`denied`;return`<div class="card">
    <h3 class="card-heading">Notifications</h3>
    <p class="muted tiny">${n?`On for this device. League alerts reach this phone even when DFL HQ is closed.`:r?`Blocked in this browser's settings. Allow notifications for DFL HQ there, then come back.`:`Off for this device. Turn them on for trades, polls, fee reminders and commissioner notes.`}</p>
    <div class="row-end">
      ${n?`<a class="btn ghost small" href="#/notifications">Choose which ones</a>`:``}
      ${r&&!n?``:`<button type="button" class="btn ${n?`ghost`:``} small" data-profile-push="${n?`off`:`on`}">${n?`Turn off on this device`:`Enable notifications`}</button>`}
    </div>
  </div>`}async function U(e){let t=ye(),n={enabled:!1,subscription:null};if(t.supported)try{n=await xe()}catch{}e.innerHTML=We(n,t)}async function Ge(e){let t=e.querySelector(Ue);t&&(await U(t),t.addEventListener(`click`,async e=>{let n=e.target.closest(`[data-profile-push]`);if(!n)return;let r=n.dataset.profilePush===`on`;n.disabled=!0;try{r?await ve():await be(),d(r?`Notifications enabled on this device`:`Notifications turned off on this device`),await U(t)}catch(e){d(e.message||`Could not change notifications`,!0),n.disabled=!1}}))}async function W(n){let r=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`id`),a;try{a=await b()}catch(e){n.innerHTML=`<h1>Profile</h1>`+c(e)+`<div class="card"><div class="card-body muted">If the members table is missing, run
       <strong>members_schema.sql</strong> in Supabase.</div></div>`;return}let o=l(),s=r?a.find(e=>String(e.id)===String(r)):o;if(!s){n.innerHTML=`<h1>Profile</h1>${h(`No profile selected.`)}`;return}let u=o&&String(o.id)===String(s.id),[f,p,g,_,v]=await Promise.all([s.sleeper_user_id?t().from(`sleeper_standings`).select(`*`).eq(`sleeper_user_id`,s.sleeper_user_id):{data:[]},t().from(`sleeper_leagues`).select(`season, champion_user_id, runner_up_user_id`),t().from(`keepers`).select(`*`),t().from(`finance_payments`).select(`*`),s.sleeper_user_id?t().from(`sleeper_users`).select(`*`).eq(`sleeper_user_id`,s.sleeper_user_id).maybeSingle():{data:null}]),y=s.sleeper_user_id?await P().catch(()=>null):null,x=y&&!y.error?M(y,s.sleeper_user_id):null,S=y&&!y.error?ae(y,s.sleeper_user_id):[],C=y&&!y.error?oe(y):null,T=s.team_name||v?.data?.team_name||``,E=(f.data||[]).sort((e,t)=>t.season-e.season),D=Ke(E,p.data||[],s.sleeper_user_id),ee=x?{...s,championships:x.titles.length}:s;x&&(D.titles=x.titles.length,D.runnerUps=x.seconds.length);let O=(g.data||[]).filter(e=>String(w(e.team,a,{member_id:e.member_id})?.id)===String(s.id)),k=(_.data||[]).filter(e=>at(e.owner_name,s.display_name)||String(w(e.team_name,a,{member_id:e.member_id})?.id)===String(s.id)).sort((e,t)=>t.season-e.season),A=[ge(),Ye(s),Xe(E,p.data||[],s.sleeper_user_id,T),C?ct(S,C,a):``,Ze(O),Qe(k)].filter(Boolean);n.innerHTML=`
    <div id="profile-wrap">
      <div data-dfl-host></div>
      ${s.notes?`<div class="card"><h3 class="card-heading">Notes</h3>
                          <div class="card-body">${m(s.notes)}</div></div>`:``}
      ${qe(D,E.length,!!x)}
      ${x?ot(x):``}
      ${x&&C?st(x,C,T):``}
      ${rt(a,s)}
      ${A.length?`<h2 class="section-title">Record &amp; reference</h2>`:``}
      ${A.join(``)}
      ${u?`<details class="profile-settings" id="profile-settings"><summary><span><small>YOUR PROFILE</small><strong>Settings &amp; privacy</strong></span><em>Golf name, appearance, notifications and access</em></summary><div class="profile-settings-body">${$e(s)}${tt()}<div data-profile-notifications-slot></div><div data-profile-privacy-slot></div><div class="profile-account-actions"><button type="button" class="btn ghost small" id="switch-member">Sign out / Switch</button></div></div></details>`:``}
    </div>
  `,u&&Ge(n),He(n,ee,u,()=>W(n),{currentTeam:T,currentSeason:v?.data?.current_season,actions:u?``:`<a class="btn ghost small" href="#/profile">Back to my profile</a>`,onRepaint:()=>{te(n)}}),n.querySelectorAll(`[data-share-rivalry-owner]`).forEach(e=>e.addEventListener(`click`,()=>{let t=S.find(t=>String(t.user)===e.dataset.shareRivalryOwner);if(!t||!C)return;let n=_e({left:C(s.sleeper_user_id).label,right:C(t.user).label,series:t});Promise.resolve(me(n)).then(e=>{e===`failed`&&d(`Could not share the rivalry stats`,!0)})})),n.querySelector(`[data-share-profile]`)?.addEventListener(`click`,async e=>{let t=e.currentTarget;t.disabled=!0;try{await Ie({member:s,career:D,extremes:x||{},seasonCount:E.length,chipSeasons:(n.querySelector(`[data-chip-eaters="badge"]`)?.title||``).split(`,`).map(e=>e.trim()).filter(Boolean)})}catch(e){d(e?.message||`Could not build that card`,!0)}finally{t.disabled=!1}}),u&&(nt(n),et(n,s)),he(n,s.id),i(n.querySelector(`#profile-wrap`),async()=>{await e(),W(n)}),n.addEventListener(`click`,e=>{e.target.closest(`#switch-member`)&&window.dispatchEvent(new CustomEvent(`dfl:pick-member`,{detail:{forgetMemberId:s.id}}))})}function G(e,t,n){return n==null?[]:e.filter(e=>e[t]!=null&&e[t]===n)}function Ke(e,t,n){let r=q(e,`wins`),i=q(e,`losses`),a=q(e,`ties`),o=r+i+a,s=e.filter(e=>e.rank!=null);return{wins:r,losses:i,ties:a,winPct:o?(r+a/2)/o:0,pointsFor:q(e,`points_for`),avgFinish:s.length?s.reduce((e,t)=>e+t.rank,0)/s.length:null,playoffs:e.filter(e=>e.made_playoffs).length,titles:G(t,`champion_user_id`,n).length,runnerUps:G(t,`runner_up_user_id`,n).length}}function qe(e,t,n=!1){return t?`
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
    </section>`:`<div class="card"><div class="card-title">Career</div>${h(`No Sleeper history linked.`)}</div>`}var Je=5;function Ye(e){let t=(e.awards||``).split(`
`).map(e=>e.trim()).filter(Boolean);if(!t.length)return``;let n=t.length>=Je;return`
    <div class="card" data-collapse="profile-awards" data-collapse-title="Awards"
         data-collapse-badge="${t.length}"${n?` data-collapse-default="folded"`:``}>
      <ul class="tidy">${t.map(e=>`<li>${m(e)}</li>`).join(``)}</ul>
    </div>`}function Xe(e,t,n,r){if(!e.length)return``;let i=new Set(G(t,`champion_user_id`,n).map(e=>e.season)),a=new Set(G(t,`runner_up_user_id`,n).map(e=>e.season));return`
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
                <td>${m(e.season)}</td>
                <td class="muted">${m(r||e.team_name||`—`)}</td>
                <td>${e.wins}-${e.losses}${e.ties?`-`+e.ties:``}</td>
                <td class="num">${Math.round(e.points_for).toLocaleString()}</td>
                <td>
                  ${e.rank??`—`}
                  ${i.has(e.season)?`<span class="pill green">champion</span>`:``}
                  ${a.has(e.season)?`<span class="pill">runner up</span>`:``}
                  ${!i.has(e.season)&&e.made_playoffs?`<span class="pill grey">playoffs</span>`:``}
                </td>
              </tr>`).join(``)}
          </tbody>
        </table>
      </div>
    </div>`}function Ze(e){if(!e.length)return``;let t=[...ee(e,`year`).entries()].sort((e,t)=>t[0]-e[0]);return`
    <div class="card" data-collapse="profile-keepers" data-collapse-default="folded"
         data-collapse-title="Keepers" data-collapse-badge="${e.length}">
      ${t.map(([e,t])=>`
        <div class="subcard">
          <strong>${m(e)}</strong>
          <ul class="tidy">
            ${t.map(e=>`<li>${m(e.player)}${e.round_cost==null?``:` <span class="muted">— round ${m(e.round_cost)}</span>`}</li>`).join(``)}
          </ul>
        </div>`).join(``)}
    </div>`}function Qe(e){if(!e.length)return``;let t=e.filter(e=>Number(e.amount_paid||0)<Number(e.amount_due||0)).length;return`
    <div class="card" data-collapse="profile-dues" data-collapse-default="folded"
         data-collapse-title="Financial status"
         data-collapse-badge="${t?`${t} due`:`Settled`}">
      <div class="tblwrap">
        <table class="tbl">
          <thead><tr><th>Season</th><th class="num">Due</th><th class="num">Paid</th><th>Status</th></tr></thead>
          <tbody>
            ${e.map(e=>{let t=Number(e.amount_due||0),n=Number(e.amount_paid||0),r=n>=t&&t>0?[`Paid`,`green`]:n>0?[`Partial`,`warn`]:[`Unpaid`,`red`];return`
                <tr>
                  <td>${m(e.season)}</td>
                  <td class="num">${v(t)}</td>
                  <td class="num">${v(n)}</td>
                  <td><span class="pill ${r[1]}">${r[0]}</span></td>
                </tr>`}).join(``)}
          </tbody>
        </table>
      </div>
    </div>`}function $e(e){let t=String(e.golf_name||``).trim();return`
    <div class="card">
      <div class="card-title">Your golf name</div>
      <p class="muted tiny">What the scorecards, the leaderboard and the shared
        cards call you. Your DFL name, your Sleeper account and all of your
        fantasy history are untouched.</p>
      <form class="golfname-form" data-golfname>
        <label for="golf-name-input">Golf name</label>
        <div class="golfname-row">
          <input id="golf-name-input" name="golfname" type="text" maxlength="40"
                 autocomplete="off" placeholder="${m(e.display_name)}" value="${m(t)}">
          <button class="btn small" type="submit">Save</button>
        </div>
        <p class="muted tiny">Leave it blank to go back to <strong>${m(e.display_name)}</strong>.</p>
      </form>
    </div>`}function et(n,r){let i=n.querySelector(`[data-golfname]`);i&&i.addEventListener(`submit`,async r=>{r.preventDefault();let a=i.golfname.value.trim(),o=i.querySelector(`button[type=submit]`);o.disabled=!0;try{let{data:r,error:i}=await t().rpc(`dfl_set_golf_name`,{p_name:a});if(i)throw i;if(!r)throw Error(`Pick your name in the top right first.`);await e().catch(()=>{}),d(a?`Golf calls you ${a}`:`Back to your DFL name`),W(n)}catch(e){d(/function|does not exist/i.test(e.message||``)?`Run golf_identity_schema.sql in Supabase`:e.message||`Could not save that name`,!0),o.disabled=!1}})}function K(){let e=r();return e===`system`?`Following your phone, which is ${p(f())} right now.`:j(e)?`${p(e)} colours, on a dark palette.`:`Always ${p(e)} on this device.`}function tt(){let e=r();return`
    <div class="card">
      <h3 class="card-heading">Appearance</h3>
      <div class="modebar" id="mode-pick">
        ${s().map(t=>`
          <button type="button" class="mode-opt ${t.id===e?`is-on`:``}"
                  data-mode-pick="${t.id}" aria-pressed="${t.id===e}">${m(t.name)}</button>`).join(``)}
      </div>
      <p class="muted tiny" id="mode-note">${m(K())}</p>
      ${j(e)?`<p class="muted tiny">Wearing ${m(p(e))} colours.
        Change that with your favourite club at the top of this page.</p>`:``}
      ${O()}
    </div>`}function nt(e){let t=e.querySelector(`#mode-pick`)?.closest(`.card`);t&&(t.addEventListener(`click`,n=>{let i=n.target.closest(`[data-mode-pick]`);if(!i)return;let a=i.dataset.modePick;E(a);let o=r();t.querySelectorAll(`[data-mode-pick]`).forEach(e=>{let t=e.dataset.modePick===o;e.classList.contains(`tt-mine`)||(e.classList.toggle(`is-on`,t),e.hasAttribute(`aria-checked`)?e.setAttribute(`aria-checked`,String(t)):e.setAttribute(`aria-pressed`,String(t)))});let s=e.querySelector(`#mode-note`);s&&(s.textContent=K())}),C(t))}function rt(e,t){let n=e.filter(e=>e.id!==t.id);return n.length?`
    <nav class="profile-member-switch" aria-label="Browse member profiles">
      <div class="profile-member-switch-head"><strong>Browse members</strong><small>${n.length} profiles</small></div>
      <div class="chiprow">
        ${n.map(e=>`<a class="chip" href="#/profile?id=${e.id}">${m(e.display_name)}</a>`).join(``)}
      </div>
    </nav>`:``}var it=/^(—|-|n\/a|)$/i;function q(e,t){return e.reduce((e,n)=>e+Number(n[t]||0),0)}function at(e,t){return!!e&&!!t&&String(e).trim().toLowerCase()===String(t).trim().toLowerCase()}function ot(e){return!e.titles.length&&!e.seconds.length?``:`
    <section class="cabinet" aria-label="Trophy cabinet">
      ${e.titles.length?`
        <div class="cab-row">
          <svg class="ico-sm" aria-hidden="true"><use href="#i-trophy"></use></svg>
          <b class="cab-n">${e.titles.length}</b>
          <span class="cab-l">${e.titles.length===1?`Championship`:`Championships`}</span>
          <span class="cab-years">${e.titles.map(e=>`<span class="cab-year">${m(e)}</span>`).join(``)}</span>
        </div>`:``}
      ${e.seconds.length?`
        <div class="cab-row is-second">
          <svg class="ico-sm" aria-hidden="true"><use href="#i-medal"></use></svg>
          <b class="cab-n">${e.seconds.length}</b>
          <span class="cab-l">Runner-up</span>
          <span class="cab-years">${e.seconds.map(e=>`<span class="cab-year">${m(e)}</span>`).join(``)}</span>
        </div>`:``}
    </section>`}function st(e,t,n){let r={seasons:[],scoring:[],streaks:[]},i=e=>String(n||e.team_name||``).trim();e.bestSeason&&r.seasons.push(J(`Best season`,Y(e.bestSeason.rank),i(e.bestSeason),`${e.bestSeason.season} · ${e.bestSeason.wins}-${e.bestSeason.losses}${e.bestSeason.ties?`-`+e.bestSeason.ties:``}`)),e.worstSeason&&e.bestSeason&&e.worstSeason.season!==e.bestSeason.season&&r.seasons.push(J(`Worst season`,Y(e.worstSeason.rank),i(e.worstSeason),`${e.worstSeason.season} · ${e.worstSeason.wins}-${e.worstSeason.losses}${e.worstSeason.ties?`-`+e.worstSeason.ties:``}`)),e.highWeek&&r.scoring.push(J(`Highest week`,e.highWeek.score.toFixed(2),``,`${e.highWeek.season} · Week ${e.highWeek.week}`)),e.lowWeek&&e.lowWeek!==e.highWeek&&r.scoring.push(J(`Lowest week`,e.lowWeek.score.toFixed(2),``,`${e.lowWeek.season} · Week ${e.lowWeek.week}`)),e.streak.win&&e.streak.win.run>=3&&r.streaks.push(J(`Longest win streak`,`${e.streak.win.run} weeks`,``,N(e.streak.win.from,e.streak.win.to))),e.streak.loss&&e.streak.loss.run>=3&&r.streaks.push(J(`Longest slide`,`${e.streak.loss.run} weeks`,``,N(e.streak.loss.from,e.streak.loss.to)));let a=[[`Seasons`,r.seasons],[`Scoring`,r.scoring],[`Streaks`,r.streaks]].filter(([,e])=>e.length);return a.length?`
    <h2 class="section-title">Career highlights</h2>
    <section class="card career-highlights">
      ${a.map(([e,t])=>`<div class="career-highlight-group"><h3>${e}</h3>${t.join(``)}</div>`).join(``)}
    </section>`:``}function J(e,t,n,r){let i=[r,n].filter(Boolean).join(` · `);return`
    <div class="career-moment">
      <span><b>${m(e)}</b>${i?`<small>${m(i)}</small>`:``}</span>
      <strong class="${it.test(String(t??``).trim())?`is-empty`:``}">${m(t)}</strong>
    </div>`}function Y(e){if(e==null)return`—`;let t=e%100;return t>=11&&t<=13?`${e}th`:e+([`th`,`st`,`nd`,`rd`][e%10]||`th`)}function ct(e,t,n){if(!e.length)return``;let r=new Map(n.map(e=>[e.sleeper_user_id,e]));return`
    <div class="card" data-collapse="profile-h2h" data-collapse-default="folded"
         data-collapse-title="Head to head"
         data-collapse-badge="${e.length} opponent${e.length===1?``:`s`}">
      <div class="tblwrap">
        <table class="tbl">
          <thead><tr>
            <th>Opponent</th><th>Record</th><th>Point edge</th><th class="num">Met</th><th>Last</th>
          </tr></thead>
          <tbody>
            ${e.map(e=>{let n=t(e.user),i=r.get(e.user),a=e.meetings>=8&&e.wins===e.losses,o=e.meetings>=5&&e.wins===0;return`
                <tr>
                  <td class="profile-rival-team">
                    ${i?`<a href="#/profile?id=${i.id}">${T({team_name:n.label,ownerName:i.display_name,identity:i},{meta:e.streak?`${e.streak.won?`Won`:`Lost`} last ${e.streak.count}`:`Series history`,compact:!0})}</a>`:m(n.label)}
                    ${a?`<span class="pill warn tiny">dead level</span>`:``}
                    ${o?`<span class="pill red tiny">never beaten them</span>`:``}
                    <button type="button" class="btn ghost small" data-share-rivalry-owner="${m(e.user)}" aria-label="Share rivalry stats against ${m(n.label)}">Share rivalry stats</button>
                  </td>
                  <td>${e.wins}-${e.losses}${e.ties?`-`+e.ties:``}</td>
                  <td class="${e.differential>0?`good`:e.differential<0?`bad`:`muted`}">${e.differential>0?`+`:``}${e.differential.toFixed(1)}<small class="rival-avg">${e.averageMargin>0?`+`:``}${e.averageMargin.toFixed(1)}/game</small></td>
                  <td class="num">${e.meetings}</td>
                  <td class="muted tiny">${e.last?`${e.last.season} Wk ${e.last.week} · ${e.last.won?`won`:`lost`} ${e.last.mine.toFixed(1)}–${e.last.theirs.toFixed(1)}`:`—`}</td>
                </tr>`}).join(``)}
          </tbody>
        </table>
      </div>
      <div class="card-meta">Every meeting on record, ${m(A)} onward.</div>
    </div>`}var X=e=>_(e),Z=(e,t=null,n)=>g(e,t,n),lt=e=>D(e),Q=(e,t,n=!0)=>`<input id="${e}" name="${t}" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" minlength="4" autocomplete="one-time-code" autocapitalize="off" spellcheck="false" style="-webkit-text-security:disc" ${n?`required`:``}>`;async function ut(){let e=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`id`),t=await b(),n=l();return e?t.find(t=>String(t.id)===String(e)):n}async function dt(e){let{data:n,error:r}=await t().rpc(`profile_lock_status`,{target_member_id:Number(e)});if(r)throw r;return!!n}function ft(e){let t=String(e?.code||``),n=String(e?.message||``).toLowerCase();return t===`PGRST202`||t===`42883`||n.includes(`profile_lock_status`)&&n.includes(`not find`)}function pt(e,n,{statusUnknown:r=!1}={}){e.innerHTML=`<div id="profile-lock-gate"><div class="pin-panel"><span class="pin-mark">${u(`lock`,{size:24})}</span><h1>${r?`Unlock profile`:`Profile locked`}</h1><p class="muted">${r?`We couldn’t confirm the lock after changing views. Enter your PIN or try the check again.`:`${m(n.display_name)} keeps this one behind a PIN.`}</p><form id="profile-unlock-form" autocomplete="off"><label for="profile-unlock-pin">Profile PIN</label>${Q(`profile-unlock-pin`,`dfl-profile-unlock`).replace(`<input `,`<input class="pin-input" `)}<label class="access-trust"><input type="checkbox" data-trust-device><span><strong>Stay unlocked on this device</strong><small>Skip this PIN on this browser until you switch profiles. Use only on your own device.</small></span></label><div class="row-end"><a class="btn ghost" href="#/home">Back</a>${r?`<button class="btn ghost" type="button" id="profile-lock-retry">Retry</button>`:``}<button class="btn" type="submit">Unlock profile</button></div></form><p class="muted tiny pin-note">Forgot it? A DFL Owner can reset the lock, but nobody can read the PIN.</p></div></div>`;let i=e.querySelector(`#profile-unlock-form`),a=e.querySelector(`#profile-unlock-pin`);a?.addEventListener(`input`,()=>{a.value=a.value.replace(/\D/g,``).slice(0,6)}),e.querySelector(`#profile-lock-retry`)?.addEventListener(`click`,()=>$(e)),setTimeout(()=>a?.focus(),0),i?.addEventListener(`submit`,async r=>{r.preventDefault();let o=i.querySelector(`button[type=submit]`),s=!!i.querySelector(`[data-trust-device]`)?.checked;o.disabled=!0;try{let{data:r,error:i}=await t().rpc(`profile_verify_pin`,{target_member_id:Number(n.id),attempted_pin:a.value});if(i)throw i;if(r!==!0)throw Error(`Wrong profile PIN`);Z(n.id,a.value,{rememberDevice:s}),d(s?`Profile unlocked on this device`:`Profile unlocked`),$(e)}catch(e){d(e.message||`Could not unlock profile`,!0),o.disabled=!1,a.select()}})}function mt(e,t,n){return n?`<div class="card" data-profile-lock-settings><div class="card-title">Profile lock</div><p class="muted tiny">Optional 4–6 digit PIN for using DFL HQ as you. You can trust your personal device when you unlock.</p><form id="profile-lock-form" autocomplete="off">${t?`<label for="profile-current-pin">Current PIN</label>${Q(`profile-current-pin`,`dfl-current-pin`)}`:``}<label for="profile-new-pin">${t?`New PIN`:`Choose a PIN`}</label>${Q(`profile-new-pin`,`dfl-new-pin`)}<div class="row-end">${t?`<button type="button" class="btn danger ghost" id="profile-disable-lock">Turn lock off</button>`:``}<button type="submit" class="btn">${t?`Change PIN`:`Turn lock on`}</button></div></form></div>`:`<div class="card note"><div class="card-title">Profile lock</div><div class="card-body muted">Profile PIN setup is ready in the app. Run <strong>profile_lock_schema.sql</strong> in Supabase to turn it on.</div></div>`}function ht(e,n,r){let i=e.querySelector(`[data-profile-lock-settings]`);if(!i)return;i.querySelectorAll(`input[inputmode="numeric"]`).forEach(e=>e.addEventListener(`input`,()=>{e.value=e.value.replace(/\D/g,``).slice(0,6)}));let a=i.querySelector(`#profile-lock-form`);a?.addEventListener(`submit`,async o=>{o.preventDefault();let s=i.querySelector(`#profile-current-pin`)?.value||null,c=i.querySelector(`#profile-new-pin`)?.value||``,l=a.querySelector(`button[type=submit]`);l.disabled=!0;try{let{error:i}=await t().rpc(`profile_set_pin`,{new_pin:c,current_pin:s});if(i)throw i;Z(n.id,c),d(r?`Profile PIN changed`:`Profile lock turned on`),$(e)}catch(e){d(e.message||`Could not save profile PIN`,!0),l.disabled=!1}}),i.querySelector(`#profile-disable-lock`)?.addEventListener(`click`,async()=>{let r=i.querySelector(`#profile-current-pin`)?.value||``;if(!r){d(`Enter your current PIN first`,!0);return}if(confirm(`Turn off your Profile PIN?`))try{let{error:i}=await t().rpc(`profile_disable_pin`,{current_pin:r});if(i)throw i;lt(n.id),d(`Profile lock turned off`),$(e)}catch(e){d(e.message||`Could not turn off profile lock`,!0)}})}async function $(e){let t;try{t=await ut()}catch(t){e.innerHTML=`<h1>Profile</h1><div class="card"><div class="card-body">${m(t.message||`Could not load member`)}</div></div>`;return}if(!t)return W(e);let n=!1,r=!0;try{n=await dt(t.id)}catch(n){if(ft(n))r=!1;else if(!X(t.id)){pt(e,t,{statusUnknown:!0});return}}if(n&&!X(t.id)){pt(e,t);return}await W(e);let i=l();if(!(i&&String(i.id)===String(t.id)))return;let a=e.querySelector(`[data-profile-privacy-slot]`);a&&(a.innerHTML=mt(t,n,r),r&&ht(e,t,n))}export{$ as render};