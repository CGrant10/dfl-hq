import{$t as e,B as t,Ct as n,Dt as r,Er as i,Et as a,Gr as o,Jt as s,Mr as c,Mt as l,Or as u,Ot as d,St as f,Ur as p,Wr as m,X as h,Xt as g,Y as _,Yr as v,Zn as y,Zr as b,Zt as x,bt as S,ei as C,i as w,jr as T,jt as E,kr as D,mt as O,on as k,q as A,t as ee,tn as j,tt as te,wt as ne,xt as re}from"../app-core-CxDY0oO0.js";import{At as M,Bt as N,G as ie,Nt as ae,Pt as P,Rt as oe,T as se,U as ce,W as le,k as ue,v as de,w as fe,x as pe}from"../home-core-Dpdfz2AN.js";import{t as me}from"../fact-share-B05StbiN.js";import{d as he,i as ge,t as _e}from"../rivalry-story-model-vbnGCmHH.js";import{a as ve,l as ye,r as be,u as xe}from"../notifications-DZzMM8jC.js";var{BG:Se,CARD:Ce,LINE:we,INK:Te,MUTED:Ee,GOLD:De,ACCENT:Oe,OK:ke,BRAND_RED:Ae,BRAND_YELLOW:je}=de,F=e=>Number.isFinite(Number(e))?Number(e):null,I=e=>F(e)==null?`—`:F(e).toFixed(1);function L(e){let t=F(e);if(t==null)return`—`;let n=[`th`,`st`,`nd`,`rd`],r=t%100;return t+(n[(r-20)%10]||n[r]||n[0])}function R(e){let t=F(e?.run);return t&&t>0?String(t):null}function Me({member:e,career:t,extremes:n={},seasonCount:r=0,chipSeasons:i=[]}={}){if(!e)return null;let a=t||{},o=F(a.wins)??0,s=F(a.losses)??0,c=F(a.ties)??0,l=o+s+c,d=F(a.winPct)??(l?(o+c/2)/l:0),f=F(a.titles)??0,p=F(a.playoffs)??0,m=F(a.runnerUps)??0,h=i.length,g=[];g.push([`Championships`,String(f)]),g.push([`Playoff trips`,String(p)]),m&&g.push([`Runner-ups`,String(m)]),n.bestSeason&&g.push([`Best finish`,L(n.bestSeason.rank)]),n.highWeek&&g.push([`Nuclear week`,I(n.highWeek.score)]);let _=R(n.streak?.win);_&&g.push([`Win streak`,`${_} straight`]);let v=[];h&&v.push([`Chip Eater`,h>1?`${h}×`:String(i[0])]),n.worstSeason&&v.push([`Basement visit`,L(n.worstSeason.rank)]),n.lowWeek&&v.push([`Crime of a week`,I(n.lowWeek.score)]);let y=R(n.streak?.loss);y&&v.push([`Loss spiral`,`${y} straight`]),!h&&m&&v.push([`Almost had it`,`${m} runner-up${m===1?``:`s`}`]);let b={who:e.display_name||`DFL`,team:(e.team_name||``).trim(),seasons:u(F(r)??0),record:`${o}-${s}${c?`-${c}`:``}`,wins:o,losses:s,ties:c,games:l,winPct:d,points:Math.round(F(a.pointsFor)??0).toLocaleString(),avgFinish:F(a.avgFinish)==null?`—`:I(a.avgFinish),titles:f,playoffs:p,runnerUps:m,chips:h,trophyCase:g.slice(0,5),crimeScene:v.slice(0,5)};return b.verdict=Ne(b,n),b}function Ne(e,t={}){let n=F(t.streak?.loss?.run)??0,r=F(t.streak?.win?.run)??0,i=F(t.worstSeason?.rank);return e.titles>0&&e.chips>0?`Has lived at both ends of the standings. Ring on one hand, hot chip in the other.`:e.chips>=2?`Multiple trips to the basement. At this point the hot chip knows the address.`:e.titles>=3?`Dynasty credentials. Annoying as hell, but the hardware makes the argument for them.`:e.titles>=1&&e.winPct>=.55?`The shit talk has documentation: winning record, playoff damage, and a ring to point at.`:n>=6?`Once lost ${n} straight. That is not a slump; that is a subscription plan.`:i!=null&&i>=10?`Has finished ${L(i)}. The standings had to add a basement level.`:e.games>=20&&e.winPct<.4?`The résumé has seen some shit. The group chat should keep the screenshots handy.`:r>=6?`Put together ${r} straight wins once. For a while, everybody else was just schedule filler.`:e.playoffs&&!e.titles&&e.runnerUps?`Knows the route to the playoffs. Still looking for the last damn turn.`:e.winPct>=.55?`Annoyingly effective. The record gives the trash talk legal standing.`:`Dangerous enough to talk shit. Inconsistent enough that the receipts stay interesting.`}function z(e){if(!e)return``;let t=[`${e.who} — ${e.record} in ${e.seasons} DFL season${e.seasons===1?``:`s`}`];return e.titles&&t.push(`${e.titles} title${e.titles===1?``:`s`}`),e.chips&&t.push(`${e.chips}× Chip Eater`),`${t.join(` · `)}. ${e.verdict}`}function Pe(e){return pe(ue(e))}async function Fe(e){let t=Me(e);if(!t)return`none`;let n=Pe(t),r=t.who.toLowerCase().replace(/[^a-z0-9]+/g,`-`),i=await fe(n,`dfl-${r}.png`,{title:`${t.who} · DFL HQ`,text:z(t)});return i===`none`&&await se({title:`${t.who} · DFL HQ`,text:z(t)}),i}var Ie=500,Le=re.avatar.maxPx,B=S;function V(e,t,n,r){let i=c({team_name:r.currentTeam||e.team_name||e.display_name,identity:{...e,profile_image:t}},{className:`avatar ph-team-mark`});return n?`<div class="ph-avatar">
    ${i}
    <button type="button" class="ph-photo-btn" data-photo-pick
            title="${t?`Change photo`:`Add a photo`}"
            aria-label="${t?`Change photo`:`Add a photo`}">${s(`camera`,{size:14})}</button>
    <input type="file" accept="image/png,image/jpeg,image/webp" hidden data-photo-file>
  </div>`:`<div class="ph-avatar">${i}</div>`}function Re(e){let t=[],n=e.joined_year||e.first_season;return n&&t.push(`<div><b>${o(n)}</b><small>Debut</small></div>`),`<div class="ph-record">${t.join(``)}<div data-chip-slot></div></div>`}function H(e,t){let n=t.currentTeam||e.display_name,r=[];return t.currentTeam&&e.display_name&&t.currentTeam!==e.display_name&&r.push(o(e.display_name)),t.currentTeam&&t.currentSeason&&r.push(`${o(t.currentSeason)} team`),`<div class="ph-id">
    <h1 class="profile-name">${o(n)}</h1>
    ${r.length?`<div class="ph-handle muted">${r.join(` · `)}</div>`:``}
  </div>`}function ze(e,t,n){let r=String(e.bio||``).trim();return`<section class="card profile-head accent">
    <div class="ph-top">
      ${V(e,e.profile_image,t,n)}
      ${H(e,n)}
      ${t?`<button type="button" class="btn ghost small ph-edit" data-dfl-edit>Edit</button>`:``}
    </div>
    ${le(e)}
    ${Re(e)}
    ${r?`<p class="dfl-bio">${o(r)}</p>`:``}
    ${n.actions?`<div class="row ph-actions">${n.actions}</div>`:``}
  </section>`}function Be(e,t,n){let r=t.image===void 0?e.profile_image:t.image;return`<section class="card profile-head accent is-editing">
    <div class="ph-top">
      ${V({...e,profile_photo_source:t.source},r,!0,n)}
      ${H(e,n)}
      <button type="button" class="btn ghost small ph-edit" data-dfl-cancel>Cancel</button>
    </div>

    <fieldset class="ph-photo-choice"><legend>Profile photo</legend><div>
      ${[`sleeper`,`dfl`].map(n=>{let i=n===`dfl`?!!r:!!(e.sleeper_team_image||e.sleeper_profile_image),a=t.source===n;return`<label class="ph-photo-option${a?` is-selected`:``}${i?``:` is-unavailable`}">
          <input type="radio" name="profile-photo-source" data-photo-source="${n}" value="${n}"${a?` checked`:``}${i?``:` disabled`}>
          ${c(n===`dfl`?{...e,profile_image:r,profile_photo_source:n,sleeper_team_image:null,sleeper_profile_image:null}:{...e,profile_image:null,profile_photo_source:n})}<span>${n===`sleeper`?`Sleeper`:`DFL upload`}</span>
        </label>`}).join(``)}
    </div></fieldset>
    ${t.needsPin?`<label class="dfl-field"><span class="u-label">Profile PIN</span><input type="password" inputmode="numeric" autocomplete="off" data-photo-pin maxlength="12" aria-label="Profile PIN"><span role="alert">Enter your profile PIN to save.</span></label>`:``}
    <p class="muted tiny ph-photo-note">
      ${r?`Photo shrunk to ${Le}px. ${o(f(r))}.`:`Tap the camera to add a photo.`}

    </p>

    ${r?`<button type="button" class="linkbtn" data-photo-clear>Remove DFL photo</button>`:``}
    <div class="dfl-field">
      <label class="u-label" for="dfl-bio">About me</label>
      <textarea id="dfl-bio" data-bio maxlength="${Ie}" rows="4"
                placeholder="Bio">${o(t.bio)}</textarea>
      <span class="muted tiny"><span data-bio-count>${t.bio.length}</span>/${Ie}</span>
    </div>

    <div data-profile-identity-editor></div>

    <div class="row-end"><button type="button" class="btn" data-dfl-save>Save</button></div>
  </section>`}async function Ve(e){let t=e.sleeper_user_id?await P().catch(()=>null):null,n=t&&!t.error?M(t,e.sleeper_user_id):null,r=[];if(e.sleeper_user_id){let{data:t}=await y().from(`sleeper_leagues`).select(`season,last_place_user_id`).eq(`last_place_user_id`,e.sleeper_user_id).order(`season`);r=(t||[]).map(e=>String(e.season))}return{career:n,extremes:n,chipSeasons:r}}function He(e,t,r,i,a={}){let o=e.querySelector(`[data-dfl-host]`);if(!o)return;let s=!1,c=null,l=()=>({bio:String(t.bio||``).trim(),image:void 0,source:t.profile_photo_source!==`dfl`&&(t.sleeper_team_image||t.sleeper_profile_image)?`sleeper`:t.profile_image?`dfl`:`sleeper`,pin:null}),u=async()=>{let e=o.querySelector(`[data-profile-identity-editor]`);if(e)try{let n=await Ve(t);e.innerHTML=ce(t,n.career,n.extremes,n.chipSeasons),ie(e,t,i)}catch{e.innerHTML=``}},d=()=>{o.innerHTML=s?Be(t,c,a):ze(t,r,a),s&&u(),a.onRepaint?.()};d(),o.addEventListener(`input`,e=>{if(c&&(e.target.matches(`[data-photo-pin]`)&&(c.pin=e.target.value),e.target.matches(`[data-bio]`))){c.bio=e.target.value;let t=o.querySelector(`[data-bio-count]`);t&&(t.textContent=String(c.bio.length))}}),o.addEventListener(`change`,async e=>{if(e.target.matches(`[data-photo-source]`)&&c){c.source=e.target.value;let n=c.image===void 0?t.profile_image:c.image;o.querySelector(`.ph-avatar`).outerHTML=V({...t,profile_photo_source:c.source},n,!0,a),o.querySelectorAll(`.ph-photo-option`).forEach(e=>e.classList.toggle(`is-selected`,e.querySelector(`[data-photo-source]`).value===c.source));return}if(!e.target.matches(`[data-photo-file]`))return;let r=e.target.files?.[0];if(r){if(!/^image\//.test(r.type)){C(`Pick an image file`,!0);return}if(r.size>B){C(`That image is over ${n(B)}`,!0);return}c||=(s=!0,l());try{c.image=await O(r,`avatar`),c.source=`dfl`,d(),C(`Photo ready (${f(c.image)}) — press Save`)}catch(e){C(e.message||`Could not read that image`,!0)}}}),o.addEventListener(`click`,async e=>{if(e.target.closest(`[data-dfl-edit]`)){s=!0,c=l(),d();return}if(e.target.closest(`[data-dfl-cancel]`)){s=!1,c=null,d();return}if(e.target.closest(`[data-photo-pick]`)){o.querySelector(`[data-photo-file]`)?.click();return}if(!c)return;if(e.target.closest(`[data-photo-clear]`)){c.image=null,c.source=`sleeper`,d();return}let n=e.target.closest(`[data-dfl-save]`);if(n){n.disabled=!0;try{if(String(x())!==String(t.id))throw Error(`Your selected member changed. Reopen Profile.`);let e={...c},{verifiedPin:n,markMemberUnlocked:r}=await D(async()=>{let{verifiedPin:e,markMemberUnlocked:t}=await import(`../app-core-CxDY0oO0.js`).then(e=>e.Z);return{verifiedPin:e,markMemberUnlocked:t}},[]);if(String(x())!==String(t.id))throw Error(`Your selected member changed. Reopen Profile.`);let{data:a,error:o}=await y().rpc(`dfl_save_profile`,{p_source:e.source,p_pin:e.pin||n(t.id)||null,p_bio:e.bio,p_image:e.image===void 0||e.image===null?null:e.image,p_clear_image:e.image===null});if(o)throw o;if(String(x())!==String(t.id))return;if(!Number(a))throw Error(`Pick your name again from the top bar and retry.`);e.pin&&r?.(t.id,e.pin),C(`Profile saved`),s=!1,c=null,await j(),(await D(()=>import(`../home-core-Dpdfz2AN.js`).then(e=>e.Rr),[])).clearAnalyzerDataCache?.(),window.dispatchEvent(new Event(`dfl:profile-updated`)),await i()}catch(e){e.code===`42501`&&c&&(c.needsPin=!0,d(),o.querySelector(`[data-photo-pin]`)?.focus()),C(e.message||`Could not save`,!0),n.disabled=!1}}})}var Ue=`[data-profile-notifications-slot]`;function We(e,t){if(!t.supported)return`<div class="card">
      <h3 class="card-heading">Notifications</h3>
      <p class="muted tiny">${o(t.reason)}</p>
    </div>`;let n=e.enabled&&!!e.subscription,r=Notification.permission===`denied`;return`<div class="card">
    <h3 class="card-heading">Notifications</h3>
    <p class="muted tiny">${n?`On for this device. League alerts reach this phone even when DFL HQ is closed.`:r?`Blocked in this browser's settings. Allow notifications for DFL HQ there, then come back.`:`Off for this device. Turn them on for trades, polls, fee reminders and commissioner notes.`}</p>
    <div class="row-end">
      ${n?`<a class="btn ghost small" href="#/notifications">Choose which ones</a>`:``}
      ${r&&!n?``:`<button type="button" class="btn ${n?`ghost`:``} small" data-profile-push="${n?`off`:`on`}">${n?`Turn off on this device`:`Enable notifications`}</button>`}
    </div>
  </div>`}async function U(e){let t=ye(),n={enabled:!1,subscription:null};if(t.supported)try{n=await xe()}catch{}e.innerHTML=We(n,t)}async function Ge(e){let t=e.querySelector(Ue);t&&(await U(t),t.addEventListener(`click`,async e=>{let n=e.target.closest(`[data-profile-push]`);if(!n)return;let r=n.dataset.profilePush===`on`;n.disabled=!0;try{r?await ve():await be(),C(r?`Notifications enabled on this device`:`Notifications turned off on this device`),await U(t)}catch(e){C(e.message||`Could not change notifications`,!0),n.disabled=!1}}))}async function W(n){let r=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`id`),i;try{i=await e()}catch(e){n.innerHTML=`<h1>Profile</h1>`+m(e)+`<div class="card"><div class="card-body muted">If the members table is missing, run
       <strong>members_schema.sql</strong> in Supabase.</div></div>`;return}let a=g(),s=r?i.find(e=>String(e.id)===String(r)):a;if(!s){n.innerHTML=`<h1>Profile</h1>${p(`No profile selected.`)}`;return}let c=a&&String(a.id)===String(s.id),[l,u,d,f,h]=await Promise.all([s.sleeper_user_id?y().from(`sleeper_standings`).select(`*`).eq(`sleeper_user_id`,s.sleeper_user_id):{data:[]},y().from(`sleeper_leagues`).select(`season, champion_user_id, runner_up_user_id`),y().from(`keepers`).select(`*`),y().from(`finance_payments`).select(`*`),s.sleeper_user_id?y().from(`sleeper_users`).select(`*`).eq(`sleeper_user_id`,s.sleeper_user_id).maybeSingle():{data:null}]),_=s.sleeper_user_id?await P().catch(()=>null):null,v=_&&!_.error?M(_,s.sleeper_user_id):null,b=_&&!_.error?ae(_,s.sleeper_user_id):[],x=_&&!_.error?oe(_):null,S=s.team_name||h?.data?.team_name||``,w=(l.data||[]).sort((e,t)=>t.season-e.season),T=Ke(w,u.data||[],s.sleeper_user_id),E=v?{...s,championships:v.titles.length}:s;v&&(T.titles=v.titles.length,T.runnerUps=v.seconds.length);let D=(d.data||[]).filter(e=>String(k(e.team,i,{member_id:e.member_id})?.id)===String(s.id)),O=(f.data||[]).filter(e=>at(e.owner_name,s.display_name)||String(k(e.team_name,i,{member_id:e.member_id})?.id)===String(s.id)).sort((e,t)=>t.season-e.season),A=[ge(),Ye(s),Xe(w,u.data||[],s.sleeper_user_id,S),x?ct(b,x,i):``,Ze(D),Qe(O)].filter(Boolean);n.innerHTML=`
    <div id="profile-wrap">
      <div data-dfl-host></div>
      ${s.notes?`<div class="card"><h3 class="card-heading">Notes</h3>
                          <div class="card-body">${o(s.notes)}</div></div>`:``}
      ${qe(T,w.length,!!v)}
      ${v?ot(v):``}
      ${v&&x?st(v,x,S):``}
      ${rt(i,s)}
      ${A.length?`<h2 class="section-title">Record &amp; reference</h2>`:``}
      ${A.join(``)}
      ${c?`<details class="profile-settings" id="profile-settings"><summary><span><small>YOUR PROFILE</small><strong>Settings &amp; privacy</strong></span><em>Golf name, appearance, notifications and access</em></summary><div class="profile-settings-body">${$e(s)}${tt()}<div data-profile-notifications-slot></div><div data-profile-privacy-slot></div><div class="profile-account-actions"><button type="button" class="btn ghost small" id="switch-member">Sign out / Switch</button></div></div></details>`:``}
    </div>
  `,c&&Ge(n),He(n,E,c,()=>W(n),{currentTeam:S,currentSeason:h?.data?.current_season,actions:c?``:`<a class="btn ghost small" href="#/profile">Back to my profile</a>`,onRepaint:()=>{te(n)}}),n.querySelectorAll(`[data-share-rivalry-owner]`).forEach(e=>e.addEventListener(`click`,()=>{let t=b.find(t=>String(t.user)===e.dataset.shareRivalryOwner);if(!t||!x)return;let n=_e({left:x(s.sleeper_user_id).label,right:x(t.user).label,series:t});Promise.resolve(me(n)).then(e=>{e===`failed`&&C(`Could not share the rivalry stats`,!0)})})),n.querySelector(`[data-share-profile]`)?.addEventListener(`click`,async e=>{let t=e.currentTarget;t.disabled=!0;try{await Fe({member:s,career:T,extremes:v||{},seasonCount:w.length,chipSeasons:(n.querySelector(`[data-chip-eaters="badge"]`)?.title||``).split(`,`).map(e=>e.trim()).filter(Boolean)})}catch(e){C(e?.message||`Could not build that card`,!0)}finally{t.disabled=!1}}),c&&(nt(n),et(n,s)),he(n,s.id),t(n.querySelector(`#profile-wrap`),async()=>{await j(),W(n)}),n.addEventListener(`click`,e=>{e.target.closest(`#switch-member`)&&window.dispatchEvent(new CustomEvent(`dfl:pick-member`,{detail:{forgetMemberId:s.id}}))})}function G(e,t,n){return n==null?[]:e.filter(e=>e[t]!=null&&e[t]===n)}function Ke(e,t,n){let r=q(e,`wins`),i=q(e,`losses`),a=q(e,`ties`),o=r+i+a,s=e.filter(e=>e.rank!=null);return{wins:r,losses:i,ties:a,winPct:o?(r+a/2)/o:0,pointsFor:q(e,`points_for`),avgFinish:s.length?s.reduce((e,t)=>e+t.rank,0)/s.length:null,playoffs:e.filter(e=>e.made_playoffs).length,titles:G(t,`champion_user_id`,n).length,runnerUps:G(t,`runner_up_user_id`,n).length}}function qe(e,t,n=!1){return t?`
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
    </section>`:`<div class="card"><div class="card-title">Career</div>${p(`No Sleeper history linked.`)}</div>`}var Je=5;function Ye(e){let t=(e.awards||``).split(`
`).map(e=>e.trim()).filter(Boolean);if(!t.length)return``;let n=t.length>=Je;return`
    <div class="card" data-collapse="profile-awards" data-collapse-title="Awards"
         data-collapse-badge="${t.length}"${n?` data-collapse-default="folded"`:``}>
      <ul class="tidy">${t.map(e=>`<li>${o(e)}</li>`).join(``)}</ul>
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
                <td>${o(e.season)}</td>
                <td class="muted">${o(r||e.team_name||`—`)}</td>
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
    </div>`}function Ze(e){if(!e.length)return``;let t=[...v(e,`year`).entries()].sort((e,t)=>t[0]-e[0]);return`
    <div class="card" data-collapse="profile-keepers" data-collapse-default="folded"
         data-collapse-title="Keepers" data-collapse-badge="${e.length}">
      ${t.map(([e,t])=>`
        <div class="subcard">
          <strong>${o(e)}</strong>
          <ul class="tidy">
            ${t.map(e=>`<li>${o(e.player)}${e.round_cost==null?``:` <span class="muted">— round ${o(e.round_cost)}</span>`}</li>`).join(``)}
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
                  <td>${o(e.season)}</td>
                  <td class="num">${b(t)}</td>
                  <td class="num">${b(n)}</td>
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
                 autocomplete="off" placeholder="${o(e.display_name)}" value="${o(t)}">
          <button class="btn small" type="submit">Save</button>
        </div>
        <p class="muted tiny">Leave it blank to go back to <strong>${o(e.display_name)}</strong>.</p>
      </form>
    </div>`}function et(e,t){let n=e.querySelector(`[data-golfname]`);n&&n.addEventListener(`submit`,async t=>{t.preventDefault();let r=n.golfname.value.trim(),i=n.querySelector(`button[type=submit]`);i.disabled=!0;try{let{data:t,error:n}=await y().rpc(`dfl_set_golf_name`,{p_name:r});if(n)throw n;if(!t)throw Error(`Pick your name in the top right first.`);await j().catch(()=>{}),C(r?`Golf calls you ${r}`:`Back to your DFL name`),W(e)}catch(e){C(/function|does not exist/i.test(e.message||``)?`Run golf_identity_schema.sql in Supabase`:e.message||`Could not save that name`,!0),i.disabled=!1}})}function K(){let e=l();return e===`system`?`Following your phone, which is ${r(ne())} right now.`:a(e)?`${r(e)} colours, on a dark palette.`:`Always ${r(e)} on this device.`}function tt(){let e=l();return`
    <div class="card">
      <h3 class="card-heading">Appearance</h3>
      <div class="modebar" id="mode-pick">
        ${d().map(t=>`
          <button type="button" class="mode-opt ${t.id===e?`is-on`:``}"
                  data-mode-pick="${t.id}" aria-pressed="${t.id===e}">${o(t.name)}</button>`).join(``)}
      </div>
      <p class="muted tiny" id="mode-note">${o(K())}</p>
      ${a(e)?`<p class="muted tiny">Wearing ${o(r(e))} colours.
        Change that with your favourite club at the top of this page.</p>`:``}
      ${ee()}
    </div>`}function nt(e){let t=e.querySelector(`#mode-pick`)?.closest(`.card`);t&&(t.addEventListener(`click`,n=>{let r=n.target.closest(`[data-mode-pick]`);if(!r)return;let i=r.dataset.modePick;E(i);let a=l();t.querySelectorAll(`[data-mode-pick]`).forEach(e=>{let t=e.dataset.modePick===a;e.classList.contains(`tt-mine`)||(e.classList.toggle(`is-on`,t),e.hasAttribute(`aria-checked`)?e.setAttribute(`aria-checked`,String(t)):e.setAttribute(`aria-pressed`,String(t)))});let o=e.querySelector(`#mode-note`);o&&(o.textContent=K())}),w(t))}function rt(e,t){let n=e.filter(e=>e.id!==t.id);return n.length?`
    <nav class="profile-member-switch" aria-label="Browse member profiles">
      <div class="profile-member-switch-head"><strong>Browse members</strong><small>${n.length} profiles</small></div>
      <div class="chiprow">
        ${n.map(e=>`<a class="chip" href="#/profile?id=${e.id}">${o(e.display_name)}</a>`).join(``)}
      </div>
    </nav>`:``}var it=/^(—|-|n\/a|)$/i;function q(e,t){return e.reduce((e,n)=>e+Number(n[t]||0),0)}function at(e,t){return!!e&&!!t&&String(e).trim().toLowerCase()===String(t).trim().toLowerCase()}function ot(e){return!e.titles.length&&!e.seconds.length?``:`
    <section class="cabinet" aria-label="Trophy cabinet">
      ${e.titles.length?`
        <div class="cab-row">
          <svg class="ico-sm" aria-hidden="true"><use href="#i-trophy"></use></svg>
          <b class="cab-n">${e.titles.length}</b>
          <span class="cab-l">${e.titles.length===1?`Championship`:`Championships`}</span>
          <span class="cab-years">${e.titles.map(e=>`<span class="cab-year">${o(e)}</span>`).join(``)}</span>
        </div>`:``}
      ${e.seconds.length?`
        <div class="cab-row is-second">
          <svg class="ico-sm" aria-hidden="true"><use href="#i-medal"></use></svg>
          <b class="cab-n">${e.seconds.length}</b>
          <span class="cab-l">Runner-up</span>
          <span class="cab-years">${e.seconds.map(e=>`<span class="cab-year">${o(e)}</span>`).join(``)}</span>
        </div>`:``}
    </section>`}function st(e,t,n){let r={seasons:[],scoring:[],streaks:[]},i=e=>String(n||e.team_name||``).trim();e.bestSeason&&r.seasons.push(J(`Best season`,Y(e.bestSeason.rank),i(e.bestSeason),`${e.bestSeason.season} · ${e.bestSeason.wins}-${e.bestSeason.losses}${e.bestSeason.ties?`-`+e.bestSeason.ties:``}`)),e.worstSeason&&e.bestSeason&&e.worstSeason.season!==e.bestSeason.season&&r.seasons.push(J(`Worst season`,Y(e.worstSeason.rank),i(e.worstSeason),`${e.worstSeason.season} · ${e.worstSeason.wins}-${e.worstSeason.losses}${e.worstSeason.ties?`-`+e.worstSeason.ties:``}`)),e.highWeek&&r.scoring.push(J(`Highest week`,e.highWeek.score.toFixed(2),``,`${e.highWeek.season} · Week ${e.highWeek.week}`)),e.lowWeek&&e.lowWeek!==e.highWeek&&r.scoring.push(J(`Lowest week`,e.lowWeek.score.toFixed(2),``,`${e.lowWeek.season} · Week ${e.lowWeek.week}`)),e.streak.win&&e.streak.win.run>=3&&r.streaks.push(J(`Longest win streak`,`${e.streak.win.run} weeks`,``,N(e.streak.win.from,e.streak.win.to))),e.streak.loss&&e.streak.loss.run>=3&&r.streaks.push(J(`Longest slide`,`${e.streak.loss.run} weeks`,``,N(e.streak.loss.from,e.streak.loss.to)));let a=[[`Seasons`,r.seasons],[`Scoring`,r.scoring],[`Streaks`,r.streaks]].filter(([,e])=>e.length);return a.length?`
    <h2 class="section-title">Career highlights</h2>
    <section class="card career-highlights">
      ${a.map(([e,t])=>`<div class="career-highlight-group"><h3>${e}</h3>${t.join(``)}</div>`).join(``)}
    </section>`:``}function J(e,t,n,r){let i=[r,n].filter(Boolean).join(` · `);return`
    <div class="career-moment">
      <span><b>${o(e)}</b>${i?`<small>${o(i)}</small>`:``}</span>
      <strong class="${it.test(String(t??``).trim())?`is-empty`:``}">${o(t)}</strong>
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
            ${e.map(e=>{let n=t(e.user),i=r.get(e.user),a=e.meetings>=8&&e.wins===e.losses,s=e.meetings>=5&&e.wins===0;return`
                <tr>
                  <td class="profile-rival-team">
                    ${i?`<a href="#/profile?id=${i.id}">${T({team_name:n.label,ownerName:i.display_name,identity:i},{meta:e.streak?`${e.streak.won?`Won`:`Lost`} last ${e.streak.count}`:`Series history`,compact:!0})}</a>`:o(n.label)}
                    ${a?`<span class="pill warn tiny">dead level</span>`:``}
                    ${s?`<span class="pill red tiny">never beaten them</span>`:``}
                    <button type="button" class="btn ghost small" data-share-rivalry-owner="${o(e.user)}" aria-label="Share rivalry stats against ${o(n.label)}">Share rivalry stats</button>
                  </td>
                  <td>${e.wins}-${e.losses}${e.ties?`-`+e.ties:``}</td>
                  <td class="${e.differential>0?`good`:e.differential<0?`bad`:`muted`}">${e.differential>0?`+`:``}${e.differential.toFixed(1)}<small class="rival-avg">${e.averageMargin>0?`+`:``}${e.averageMargin.toFixed(1)}/game</small></td>
                  <td class="num">${e.meetings}</td>
                  <td class="muted tiny">${e.last?`${e.last.season} Wk ${e.last.week} · ${e.last.won?`won`:`lost`} ${e.last.mine.toFixed(1)}–${e.last.theirs.toFixed(1)}`:`—`}</td>
                </tr>`}).join(``)}
          </tbody>
        </table>
      </div>
      <div class="card-meta">Every meeting on record, ${o(i)} onward.</div>
    </div>`}var X=e=>_(e),Z=(e,t=null,n)=>h(e,t,n),lt=e=>A(e),Q=(e,t,n=!0)=>`<input id="${e}" name="${t}" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" minlength="4" autocomplete="one-time-code" autocapitalize="off" spellcheck="false" style="-webkit-text-security:disc" ${n?`required`:``}>`;async function ut(){let t=new URLSearchParams(location.hash.split(`?`)[1]||``).get(`id`),n=await e(),r=g();return t?n.find(e=>String(e.id)===String(t)):r}async function dt(e){let{data:t,error:n}=await y().rpc(`profile_lock_status`,{target_member_id:Number(e)});if(n)throw n;return!!t}function ft(e){let t=String(e?.code||``),n=String(e?.message||``).toLowerCase();return t===`PGRST202`||t===`42883`||n.includes(`profile_lock_status`)&&n.includes(`not find`)}function pt(e,t,{statusUnknown:n=!1}={}){e.innerHTML=`<div id="profile-lock-gate"><div class="pin-panel"><span class="pin-mark">${s(`lock`,{size:24})}</span><h1>${n?`Unlock profile`:`Profile locked`}</h1><p class="muted">${n?`We couldn’t confirm the lock after changing views. Enter your PIN or try the check again.`:`${o(t.display_name)} keeps this one behind a PIN.`}</p><form id="profile-unlock-form" autocomplete="off"><label for="profile-unlock-pin">Profile PIN</label>${Q(`profile-unlock-pin`,`dfl-profile-unlock`).replace(`<input `,`<input class="pin-input" `)}<label class="access-trust"><input type="checkbox" data-trust-device><span><strong>Stay unlocked on this device</strong><small>Skip this PIN on this browser until you switch profiles. Use only on your own device.</small></span></label><div class="row-end"><a class="btn ghost" href="#/home">Back</a>${n?`<button class="btn ghost" type="button" id="profile-lock-retry">Retry</button>`:``}<button class="btn" type="submit">Unlock profile</button></div></form><p class="muted tiny pin-note">Forgot it? A DFL Owner can reset the lock, but nobody can read the PIN.</p></div></div>`;let r=e.querySelector(`#profile-unlock-form`),i=e.querySelector(`#profile-unlock-pin`);i?.addEventListener(`input`,()=>{i.value=i.value.replace(/\D/g,``).slice(0,6)}),e.querySelector(`#profile-lock-retry`)?.addEventListener(`click`,()=>$(e)),setTimeout(()=>i?.focus(),0),r?.addEventListener(`submit`,async n=>{n.preventDefault();let a=r.querySelector(`button[type=submit]`),o=!!r.querySelector(`[data-trust-device]`)?.checked;a.disabled=!0;try{let{data:n,error:r}=await y().rpc(`profile_verify_pin`,{target_member_id:Number(t.id),attempted_pin:i.value});if(r)throw r;if(n!==!0)throw Error(`Wrong profile PIN`);Z(t.id,i.value,{rememberDevice:o}),C(o?`Profile unlocked on this device`:`Profile unlocked`),$(e)}catch(e){C(e.message||`Could not unlock profile`,!0),a.disabled=!1,i.select()}})}function mt(e,t,n){return n?`<div class="card" data-profile-lock-settings><div class="card-title">Profile lock</div><p class="muted tiny">Optional 4–6 digit PIN for using DFL HQ as you. You can trust your personal device when you unlock.</p><form id="profile-lock-form" autocomplete="off">${t?`<label for="profile-current-pin">Current PIN</label>${Q(`profile-current-pin`,`dfl-current-pin`)}`:``}<label for="profile-new-pin">${t?`New PIN`:`Choose a PIN`}</label>${Q(`profile-new-pin`,`dfl-new-pin`)}<div class="row-end">${t?`<button type="button" class="btn danger ghost" id="profile-disable-lock">Turn lock off</button>`:``}<button type="submit" class="btn">${t?`Change PIN`:`Turn lock on`}</button></div></form></div>`:`<div class="card note"><div class="card-title">Profile lock</div><div class="card-body muted">Profile PIN setup is ready in the app. Run <strong>profile_lock_schema.sql</strong> in Supabase to turn it on.</div></div>`}function ht(e,t,n){let r=e.querySelector(`[data-profile-lock-settings]`);if(!r)return;r.querySelectorAll(`input[inputmode="numeric"]`).forEach(e=>e.addEventListener(`input`,()=>{e.value=e.value.replace(/\D/g,``).slice(0,6)}));let i=r.querySelector(`#profile-lock-form`);i?.addEventListener(`submit`,async a=>{a.preventDefault();let o=r.querySelector(`#profile-current-pin`)?.value||null,s=r.querySelector(`#profile-new-pin`)?.value||``,c=i.querySelector(`button[type=submit]`);c.disabled=!0;try{let{error:r}=await y().rpc(`profile_set_pin`,{new_pin:s,current_pin:o});if(r)throw r;Z(t.id,s),C(n?`Profile PIN changed`:`Profile lock turned on`),$(e)}catch(e){C(e.message||`Could not save profile PIN`,!0),c.disabled=!1}}),r.querySelector(`#profile-disable-lock`)?.addEventListener(`click`,async()=>{let n=r.querySelector(`#profile-current-pin`)?.value||``;if(!n){C(`Enter your current PIN first`,!0);return}if(confirm(`Turn off your Profile PIN?`))try{let{error:r}=await y().rpc(`profile_disable_pin`,{current_pin:n});if(r)throw r;lt(t.id),C(`Profile lock turned off`),$(e)}catch(e){C(e.message||`Could not turn off profile lock`,!0)}})}async function $(e){let t;try{t=await ut()}catch(t){e.innerHTML=`<h1>Profile</h1><div class="card"><div class="card-body">${o(t.message||`Could not load member`)}</div></div>`;return}if(!t)return W(e);let n=!1,r=!0;try{n=await dt(t.id)}catch(n){if(ft(n))r=!1;else if(!X(t.id)){pt(e,t,{statusUnknown:!0});return}}if(n&&!X(t.id)){pt(e,t);return}await W(e);let i=g();if(!(i&&String(i.id)===String(t.id)))return;let a=e.querySelector(`[data-profile-privacy-slot]`);a&&(a.innerHTML=mt(t,n,r),r&&ht(e,t,n))}export{$ as render};