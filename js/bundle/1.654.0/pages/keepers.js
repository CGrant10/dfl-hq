import{$ as e,$t as t,B as n,F as r,Fn as i,Gr as a,I as o,L as s,Ln as c,M as l,O as u,R as d,Rn as f,Ur as p,Xt as m,Yr as h,Zn as g,an as _,ei as v,j as y,k as b,lr as x,tr as S,xr as C,z as w}from"../app-core-BRkBrj2S.js";import{D as T,Qi as ee,T as E,Zi as D,_i as O,hi as te,mi as k,pi as ne,v as A,vi as re,w as j,x as M}from"../home-core-CNdH2XoV.js";import{a as N,c as ie,d as ae,f as oe,i as P,l as se,n as F,s as I,u as ce}from"../keeper-rules-iB5MCYxx.js";var le=/keeper_self_status|keeper_set_self|keeper_clear_self|does not exist|not find the function|schema cache/i;async function ue(e){try{let{data:t,error:n}=await g().rpc(`keeper_self_status`,{target_season:Number(e)});if(n)throw n;return(Array.isArray(t)?t[0]:t)||null}catch(e){if(le.test(e?.message||``))return null;throw e}}async function de(e,t){if(!t)return[];let{data:n,error:r}=await g().from(`keepers`).select(`id,player_id,player_name,player_pos,player_team,round_cost,basis_round,basis_season,self_submitted,created_at`).eq(`year`,Number(e)).eq(`member_id`,t).order(`created_at`,{ascending:!1});if(r)throw r;return n||[]}function fe(e=[]){return e.filter(e=>e.standing===`eligible`&&e.keeperCost!=null)}function pe(e){return`${e.basisSeason&&e.basisRound?`${e.basisSeason} R${e.basisRound}`:`no draft round`} → R${e.keeperCost}`}function me(e){if(!e||!e.max)return``;let t=Array.from({length:e.max},(t,n)=>`<i class="${n<e.year?`is-used`:``}"></i>`).join(``),n=e.left===0?`final season`:`${e.left} season${e.left===1?``:`s`} left`;return`<span class="ks-tenure ${e.final?`is-final`:``}">
    <span class="ks-pips" aria-hidden="true">${t}</span>
    <b>Year ${e.year}/${e.max}</b>
    <em>${a(n)}${e.firstSeason?` · kept since ${e.firstSeason}`:``}</em>
  </span>`}function L(e,t,{keeperRows:n=[],maxKeeperSeasons:r=null,memberId:i=null}={}){return e.length?`<ul class="ks-mine">${e.map(e=>{let o=se(n,{playerId:e.player_id,memberId:i,season:t,max:r});return`
    <li>
      <div class="ks-line">
        <strong>${a(e.player_name||e.player_id)}</strong>
        ${e.player_pos?`<span class="ks-pos">${a(e.player_pos)}</span>`:``}
        <span class="ks-cost">R${e.round_cost??`—`}</span>
      </div>
      ${me(o)}
      <div class="ks-line ks-sub">
        ${e.basis_season&&e.basis_round?`<span class="ks-basis">from ${e.basis_season} R${e.basis_round}</span>`:``}
        ${e.self_submitted===!1?`<span class="ks-basis">entered by the commissioner &middot; you can change it</span>`:``}
      </div>
    </li>`}).join(``)}</ul>`:`<p class="ks-none">You have not chosen a keeper for ${t} yet.</p>`}function he({season:t,status:n,mine:r=[],options:i=[],keeperRows:o=[],maxKeeperSeasons:s=null}){if(!n)return``;let c=n.member_id?e(n.member_id):null,l=!!n.needs_pin&&!c;if(!n.member_id)return`<section class="card keeper-self"><div class="card-body">
      <h3 class="card-heading">Your ${t} keeper</h3>
      <p class="muted">Pick your name in the top right to choose your keeper.</p>
    </div></section>`;if(n.locked)return`<section class="card keeper-self is-locked"><div class="card-body">
      <h3 class="card-heading">Your ${t} keeper</h3>
      ${L(r,t,{keeperRows:o,maxKeeperSeasons:s,memberId:n.member_id})}
      <p class="ks-locked">Keepers for ${t} are locked. Ask the commissioner if
        something is wrong.</p>
    </div></section>`;let u=Number(n.max_keepers)||1,d=Number(n.used_slots)||0;return`<section class="card keeper-self"><div class="card-body">
    <h3 class="card-heading">Your ${t} keeper</h3>
    ${L(r,t,{keeperRows:o,maxKeeperSeasons:s,memberId:n.member_id})}

    ${i.length?`
      <form class="ks-form" data-keeper-self-form autocomplete="off">
        <label for="ks-player">${d>=u&&u===1?`Change to`:`Keep`}</label>
        <select id="ks-player" name="player" required>
          <option value="">Choose a player…</option>
          ${i.map(e=>`
            <option value="${a(e.playerId)}"
                    data-name="${a(e.name||``)}"
                    data-pos="${a(e.position||``)}"
                    data-team="${a(e.nflTeam||``)}">
              ${a(e.name||e.playerId)}${e.position?` (${a(e.position)})`:``} — ${a(pe(e))}
            </option>`).join(``)}
        </select>

        ${l?`
          <label for="ks-pin">Your Profile PIN</label>
          <input id="ks-pin" name="pin" type="text" inputmode="numeric" pattern="[0-9]*"
                 minlength="4" maxlength="6" autocomplete="one-time-code"
                 autocapitalize="off" spellcheck="false" required
                 style="-webkit-text-security:disc">
`:``}

        <div class="row-end">
          ${r.length?`<button type="button" class="btn ghost small" data-keeper-self-clear>Remove</button>`:``}
          <button type="submit" class="btn">${r.length?`Change my keeper`:`Save my keeper`}</button>
        </div>
        <p class="ks-error" data-keeper-self-error></p>
      </form>
      ${u>1?`<p class="muted tiny">The league allows ${u} keepers.
        Choosing more than that replaces your oldest.</p>`:``}
    `:`
      <p class="muted tiny">None of the players on your roster can be priced automatically
        yet - the ${t-1} draft round is missing for them. The commissioner enters
        those by hand.</p>`}
  </div></section>`}function ge(t,{season:n,memberId:r=null,options:i=[],onSaved:a=()=>{}}={}){if(!t)return;let o=new Map(i.map(e=>[String(e.playerId),e])),s=(e,t)=>{let n=e.querySelector(`[data-keeper-self-error]`);n?n.textContent=t:v(t,!0)};t.addEventListener(`submit`,async t=>{let i=t.target.closest(`[data-keeper-self-form]`);if(!i)return;t.preventDefault();let c=i.querySelector(`button[type="submit"]`),l=i.querySelector(`[data-keeper-self-error]`);l&&(l.textContent=``);let u=i.player?.value,d=o.get(String(u));if(!d){s(i,`Choose a player first.`);return}c.disabled=!0;try{let{error:t}=await g().rpc(`keeper_set_self`,{target_season:Number(n),pick_player_id:String(d.playerId),pick_name:d.name||null,pick_pos:d.position||null,pick_nfl_team:d.nflTeam||null,attempted_pin:i.pin?.value||e(r)||null});if(t)throw t;v(`${d.name||`Your keeper`} saved`),a()}catch(e){c.disabled=!1,s(i,e?.message||`That could not be saved.`)}}),t.addEventListener(`click`,async t=>{let i=t.target.closest(`[data-keeper-self-clear]`);if(!i)return;let o=i.closest(`[data-keeper-self-form]`);if(confirm(`Remove your ${n} keeper?`)){i.disabled=!0;try{let{error:t}=await g().rpc(`keeper_clear_self`,{target_season:Number(n),attempted_pin:o?.pin?.value||e(r)||null});if(t)throw t;v(`Your keeper was removed`),a()}catch(e){i.disabled=!1,s(o,e?.message||`That could not be removed.`)}}})}var _e=900;function ve(e,t){let n=Number(e),r=Number(t);return!Number.isFinite(n)||n<=0||!Number.isFinite(r)||r<2?null:Math.ceil(n/r)}function ye(e,t){let n=e=>e==null||e===``?NaN:Number(e),r=n(e),i=n(t);return!Number.isFinite(r)||!Number.isFinite(i)?null:r-i}function R(e){return e==null?null:e===0?`0 rounds`:`${e>0?`+`:`−`}${Math.abs(e)} ${Math.abs(e)===1?`round`:`rounds`}`}function be(e=[],{leagueSize:t,scoringFormat:n=`ppr`,season:r=null}={}){let i=`adp_${n}`,a=r?`Sleeper ADP · ${r}`:`Sleeper ADP`,o=[];for(let t of e||[]){if(!t||t.player_id==null)continue;let e=String(t.player?.position||``).toUpperCase();if(!k(e))continue;let n=Number(t.stats?.[i]);if(!Number.isFinite(n)||n<=0||n>=_e)continue;let r=Number(t.last_modified??t.updated_at);o.push({playerId:String(t.player_id),position:e,adp:n,updatedMs:Number.isFinite(r)?r:null})}o.sort((e,t)=>e.adp-t.adp||e.playerId.localeCompare(t.playerId));let s=new Map;return o.map((e,r)=>{let i=(s.get(e.position)||0)+1;return s.set(e.position,i),{playerId:e.playerId,rank:r+1,positionRank:i,adp:e.adp,projectedRound:ve(e.adp,t),position:e.position,source:a,scoringFormat:n,updatedAt:e.updatedMs?new Date(e.updatedMs).toISOString():null}})}function xe(e,{now:t=Date.now(),staleAfterDays:n=4}={}){let r=e?Date.parse(e):NaN;if(!Number.isFinite(r))return{updatedAt:null,ageDays:null,stale:!1,unknown:!0,label:null};let i=Math.floor((Number(t)-r)/864e5),a=new Date(r).toLocaleDateString(void 0,{month:`short`,day:`numeric`});return{updatedAt:e,ageDays:i,unknown:!1,stale:i>=n,label:i>=n?`Updated ${a} · may be stale`:`Updated ${a}`}}function z(e=[],{now:t=Date.now()}={}){let n=new Map;for(let t of e)t&&t.playerId!=null&&n.set(String(t.playerId),t);let r=e[0]||null;return{available:n.size>0,get:e=>n.get(String(e))||null,source:r?.source||null,scoringFormat:r?.scoringFormat||null,updatedAt:r?.updatedAt||null,freshness:xe(r?.updatedAt||null,{now:t}),size:n.size}}var B=z([]),V=new Map,H={KNOWN:`cost-known`,NO_COST:`cost-unknown`,NO_ROUND:`no-prior-round`,UNKNOWN:`unknown-player`},U={QB:12,RB:24,WR:30,TE:12};function Se(e){if(e==null||e===``)return null;let t=Number(e);return Number.isFinite(t)&&t>=1?t:null}function W(e,t){let n=U[String(e||``).toUpperCase()],r=Se(t);return!n||r==null?!1:r<=n}function Ce({playerIds:e=[],players:t={},draftPicks:n=[],sleeperUserId:r=null,rules:i=null,targetSeason:a=null,keeperRows:o=[],memberId:s=null,market:c=B,production:l=V}){let u=N(a);return e.map(String).filter(e=>{let n=t[e];return!n||k(n.p)}).map(e=>{let d=t[e]||null,f=c.get(e),p=l.get?.(e)||null,m=d?.n||null,h=d?.p||``,g=d?.t||``,_=d?!g||g===`FA`:!1,v=ae(n,e,{targetSeason:a}),y=n.find(t=>t&&String(t.player_id)===e&&Number(t.season)===u.draftBasisSeason)||null,b=y&&r!=null?String(y.sleeper_user_id)===String(r):null,x=ce(o,{playerId:e,memberId:s,beforeSeason:a}),S=ie({config:i,targetSeason:a,basisRound:v.round,basisSeason:v.season,priorKeeperSeasons:x}),C;C=d?S.state===`eligible`?H.KNOWN:v.round==null?H.NO_ROUND:H.NO_COST:H.UNKNOWN;let w=f?.projectedRound??null,T=ye(S.calculatedRound,w);return{playerId:e,name:m,position:h,nflTeam:g,freeAgent:_,basisRound:v.round,basisSeason:v.season,basisFound:v.found,basisReason:v.reason,basisOtherSeasons:v.otherSeasons,draftedByMe:b,draftPickNo:y?Number(y.pick_no):null,priorKeeperSeasons:x,class:C,keeperCost:S.calculatedRound,keeperYear:S.keeperYear,maxKeeperYears:S.maxKeeperYears,finalKeeperYear:S.finalKeeperYear,standing:S.state,standingReason:S.reason,reviewNeeded:S.reviewNeeded,productionSeason:u.productionSeason,productionPoints:p?.points??null,productionGames:p?.games??null,positionRank:p?.positionRank??null,positionFinish:p?.label??null,strongProduction:W(h,p?.positionRank),marketSeason:u.marketSeason,marketAdp:f?.adp??null,marketRank:f?.rank??null,marketPositionRank:f?.positionRank??null,marketProjectedRound:w,strongMarket:W(h,f?.positionRank),roundValue:T,roundValueLabel:R(T),atFloor:S.calculatedRound!=null&&S.calculatedRound<=1}})}function we(e=[],t=B){let n=e.some(e=>e.productionPoints!=null),r=t.available&&e.some(e=>e.marketProjectedRound!=null);return n&&r?{level:1,name:`full`,hasProduction:n,hasMarket:r}:n?{level:2,name:`no-market`,hasProduction:n,hasMarket:r}:r?{level:3,name:`no-production`,hasProduction:n,hasMarket:r}:{level:4,name:`facts-only`,hasProduction:n,hasMarket:r}}var Te=4,Ee=24;function G(e,t){let n=Se(t);if(n==null)return 0;let r=U[String(e||``).toUpperCase()]||0;if(!r)return 0;let i=r-n+1;return i<=0?0:Math.round(i/r*Ee)}function K(e){return(e.roundValue==null?0:e.roundValue*Te)+G(e.position,e.positionRank)+G(e.position,e.marketPositionRank)}function De(e=[]){let t=e=>e.standing===`unavailable`?3:e.class===H.KNOWN?0:e.class===H.UNKNOWN?2:1;return[...e].sort((e,n)=>t(e)-t(n)||(e.freeAgent===n.freeAgent?K(n)-K(e)||(e.keeperCost!=null&&n.keeperCost!=null&&e.keeperCost!==n.keeperCost?n.keeperCost-e.keeperCost:String(e.name||e.playerId).localeCompare(String(n.name||n.playerId))):e.freeAgent?1:-1))}var q={BEST_VALUE:`BEST VALUE`,BEST_PLAYER:`BEST PLAYER`,SAFE_CHOICE:`SAFE CHOICE`,VALUE_PLAY:`VALUE PLAY`,FINAL_YEAR:`FINAL-YEAR VALUE`,POOR_VALUE:`POOR VALUE`,LIMIT_REACHED:`Keeper limit reached`,NEEDS_REVIEW:`Needs review`,RETURNING:`You drafted them`,ACQUIRED:`Acquired, not drafted`,NOT_ON_NFL:`Not on an NFL roster`,UNKNOWN_ID:`Not in the Sleeper player list`};function Oe(e,t=[]){if(e.class===H.UNKNOWN)return[q.UNKNOWN_ID];let n=[],r=t.filter(e=>e.standing===`eligible`),i=r.filter(e=>e.roundValue!=null).filter(e=>e.roundValue>=2&&e.strongProduction);i.length&&e.playerId===Ae(i,e=>-(e.roundValue*1e3+K(e)))&&n.push(q.BEST_VALUE);let a=r.filter(e=>e.marketRank!=null||e.positionRank!=null);return e.standing===`eligible`&&a.length>1&&e.playerId===Ae(a,ke)&&n.push(q.BEST_PLAYER),e.standing===`eligible`&&e.strongProduction&&e.strongMarket&&e.roundValue!=null&&(e.roundValue>0||e.atFloor&&e.roundValue>=0)&&n.push(q.SAFE_CHOICE),e.standing===`eligible`&&e.roundValue!=null&&e.roundValue>=2&&!e.strongProduction&&n.push(q.VALUE_PLAY),e.standing===`eligible`&&e.finalKeeperYear&&e.roundValue!=null&&e.roundValue>0&&n.push(q.FINAL_YEAR),e.standing===`eligible`&&e.roundValue!=null&&e.roundValue<0&&!e.atFloor&&!e.strongProduction&&n.push(q.POOR_VALUE),e.standing===`unavailable`&&n.push(q.LIMIT_REACHED),e.reviewNeeded&&n.push(q.NEEDS_REVIEW),e.draftedByMe===!0&&n.push(q.RETURNING),e.draftedByMe===!1&&n.push(q.ACQUIRED),e.freeAgent&&n.push(q.NOT_ON_NFL),n}function ke(e){if(e.marketRank!=null)return e.marketRank;let t=G(e.position,e.positionRank);return t?1e3-t:9999}function Ae(e,t){let n=null,r=1/0;for(let i of[...e].sort((e,t)=>String(e.playerId).localeCompare(String(t.playerId)))){let e=t(i);e<r&&(r=e,n=i)}return n?.playerId??null}function je(e){if(e.class===H.UNKNOWN)return[{label:`Player`,value:q.UNKNOWN_ID}];let t=[];return e.productionPoints!=null&&t.push({label:`${e.productionSeason} performance`,value:`${e.productionPoints.toFixed(1)} DFL pts${e.positionFinish?` · ${e.positionFinish}`:``}`}),t.push({label:`${e.basisSeason??`Previous`} DFL draft`,value:e.basisRound==null?`Not found — needs review`:`Round ${e.basisRound}`}),e.keeperCost==null?e.standing===`unavailable`&&t.push({label:`Keeper`,value:e.standingReason}):t.push({label:`${e.marketSeason??``} keeper`.trim(),value:`Round ${e.keeperCost}${e.keeperYear!=null&&e.maxKeeperYears!=null?` · Year ${e.keeperYear} of ${e.maxKeeperYears}`:``}`}),e.marketAdp!=null&&t.push({label:`${e.marketSeason} market`,value:`ADP ${Pe(e.marketAdp)}${e.marketProjectedRound==null?``:` · Expected Round ${e.marketProjectedRound}`}`}),e.roundValueLabel&&t.push({label:`Draft value`,value:e.roundValueLabel}),t}function Me(e){if(e.class===H.UNKNOWN)return`This id is not in the Sleeper player list, so nothing can be said about them.`;if(e.standing===`unavailable`)return e.standingReason;if(e.reviewNeeded)return`${e.basisReason} — a commissioner can enter the keeper round to record this one.`;let t=[];if(e.productionPoints!=null){let n=U[String(e.position||``).toUpperCase()]||0,r=e.positionFinish?` (${e.positionFinish})`:``;t.push(e.strongProduction?e.positionRank<=Math.ceil(n/2)?`Strong ${e.productionSeason} production${r}`:`A startable ${e.productionSeason}${r}`:`A quieter ${e.productionSeason}${r}`)}if(e.marketProjectedRound!=null&&t.push(`an expected Round ${e.marketProjectedRound} price in ${e.marketSeason}`),e.keeperCost!=null&&t.push(`a Round ${e.keeperCost} keeper cost`),!t.length)return e.standingReason;let n=t.length===1?t[0]:`${t.slice(0,-1).join(`, `)} and ${t.at(-1)}`;return e.roundValue!=null&&e.roundValue>0?`${n} — ${R(e.roundValue)} of draft value.`:e.roundValue===0?e.atFloor?`${n} — the cheapest a keeper can cost under these rules.`:`${n} — keeping them costs exactly what drafting them would.`:e.roundValue!=null&&e.roundValue<0?`${n} — ${R(e.roundValue)}: the keeper is the more expensive way to get them.`:e.marketProjectedRound==null?`${n}. No market price for ${e.marketSeason} yet, so this is not a value claim.`:`${n}.`}function Ne(e){return{player:e.name||`Player ${e.playerId}`,position:e.position,nflTeam:e.nflTeam,productionSeason:e.productionSeason,productionPoints:e.productionPoints,positionFinish:e.positionFinish,basisSeason:e.basisSeason,basisRound:e.basisRound,keeperSeason:e.marketSeason,keeperRound:e.keeperCost,keeperYear:e.keeperYear,maxKeeperYears:e.maxKeeperYears,marketSeason:e.marketSeason,marketAdp:e.marketAdp,expectedRound:e.marketProjectedRound,roundValue:e.roundValue,standing:e.standing}}function Pe(e){return Math.round(Number(e)*10)/10}function Fe(e){let{member:t=null,sleeperUserId:n=null,roster:r=null,players:i=null,draftPicks:a=[],rules:o=null,targetSeason:s=null,keeperRows:c=[],maxKeepers:l=null,market:u=B,production:d=V}=e||{};if(!t)return{state:`no-member`};if(!n)return{state:`no-sleeper-id`,member:t};if(!r)return{state:`no-roster`,member:t,sleeperUserId:n};let f=Array.isArray(r.players)?r.players.map(String):[];if(!f.length)return{state:`no-players`,member:t,sleeperUserId:n,roster:r};let p=De(Ce({playerIds:f,players:i||{},draftPicks:a,sleeperUserId:n,rules:o,targetSeason:s,keeperRows:c,memberId:t?.id,market:u,production:d})),m=N(s),h=we(p,u);return{state:`ready`,member:t,sleeperUserId:n,roster:r,rules:o,targetSeason:s,maxKeepers:l,keeperRows:c,context:m,positions:ne,data:h,market:{available:u.available,source:u.source,scoringFormat:u.scoringFormat,updatedAt:u.updatedAt,freshness:u.freshness},candidates:p,counts:{total:p.length,costKnown:p.filter(e=>e.standing===`eligible`).length,basisKnown:p.filter(e=>e.basisRound!=null).length,noPriorRound:p.filter(e=>e.basisRound==null&&e.class!==H.UNKNOWN).length,unavailable:p.filter(e=>e.standing===`unavailable`).length,needsReview:p.filter(e=>e.reviewNeeded&&e.class!==H.UNKNOWN).length,unknownPlayer:p.filter(e=>e.class===H.UNKNOWN).length,withProduction:p.filter(e=>e.productionPoints!=null).length,withMarket:p.filter(e=>e.marketProjectedRound!=null).length},shortlist:Math.min(p.length,Math.max(3,(Number(l)||0)+2))}}async function Ie({season:e,onSaved:t=()=>{}}={}){let n=document.createElement(`div`);n.className=`overlay ke-overlay`,n.innerHTML=`
    <div class="overlay-card wide ke-card" role="dialog" aria-modal="true"
         aria-labelledby="ke-title">
      <header class="ke-head">
        <div>
          <span class="eyebrow">Record a keeper</span>
          <h2 id="ke-title">${a(e??``)} keepers</h2>
          <p class="muted tiny" data-ke-rules></p>
        </div>
        <button type="button" class="btn ghost small" data-ke-close>Close</button>
      </header>
      <div class="ke-body" data-ke-body>
        <p class="muted tiny">Loading the league…</p>
      </div>
    </div>`,document.body.appendChild(n);let r=C(n.querySelector(`.ke-card`),{initial:()=>n.querySelector(`[data-ke-search]`)||n.querySelector(`[data-ke-member]`)||n.querySelector(`[data-ke-close]`)}),i=()=>{document.removeEventListener(`keydown`,o),window.removeEventListener(`hashchange`,i),r(),n.remove()},o=e=>{e.key===`Escape`&&i()};document.addEventListener(`keydown`,o),window.addEventListener(`hashchange`,i),n.addEventListener(`click`,e=>{e.target===n&&i()}),n.querySelector(`[data-ke-close]`).addEventListener(`click`,i);let s=n.querySelector(`[data-ke-body]`),c;try{c=await Re(e)}catch(e){s.innerHTML=`<p class="muted">Could not load the league. ${a(e.message||``)}</p>`;return}let l=I(c.rules),u=oe(c.rules,{targetSeason:c.season});n.querySelector(`[data-ke-rules]`).textContent=l?`${e} rules · ${l}${u?` — ${u.text}`:``}`:`No keeper rules are configured for this season`;let d={step:`member`,member:null,pick:null,search:``},f=()=>{d.step===`member`?s.innerHTML=Be(c):d.step===`player`?s.innerHTML=Ve(c,d):s.innerHTML=We(c,d),p()};function p(){s.querySelector(`[data-ke-back]`)?.addEventListener(`click`,()=>{d.step=d.step===`review`?`player`:`member`,d.step===`member`&&(d.pick=null),f()}),s.querySelectorAll(`[data-ke-member]`).forEach(e=>{e.addEventListener(`click`,async()=>{d.member=c.members.find(t=>String(t.id)===e.dataset.keMember)||null,d.search=``,d.step=`player`,f(),await ze(c,d.member),d.step===`player`&&f()})});let e=s.querySelector(`[data-ke-search]`);e&&e.addEventListener(`input`,()=>{d.search=e.value;let t=s.querySelector(`[data-ke-list]`);t&&(t.innerHTML=He(c,d)),m()}),m();let t=s.querySelector(`[data-ke-form] input[name=round]`);if(t){let e=s.querySelector(`[data-ke-override]`),n=d.pick?.standing?.calculatedRound??null;t.addEventListener(`input`,()=>{let r=Number(t.value),i=n!=null&&Number.isFinite(r)&&r!==n;e.textContent=i?`Override — the rules calculate R${n}. This will be saved as R${r}.`:n==null?`No calculated value — the round you enter is the record.`:`Calculated R${n}. Change it only to overrule the rules.`,e.classList.toggle(`is-override`,i)})}s.querySelector(`[data-ke-form]`)?.addEventListener(`submit`,async e=>{e.preventDefault(),await h(e.currentTarget)}),s.querySelector(`[data-ke-next]`)?.addEventListener(`click`,()=>{d.step=`member`,d.member=null,d.pick=null,f()})}function m(){s.querySelectorAll(`[data-ke-player]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=c.rosters.get(String(d.member.id));d.pick=t?.candidates.find(t=>t.playerId===e.dataset.kePlayer)||null,d.pick&&(d.step=`review`,f())})})}f();async function h(e){let n=e.querySelector(`button[type=submit]`);n.disabled=!0;let r=d.pick,i=Number(e.round.value),a=r.standing.calculatedRound,o=Number.isFinite(i)&&i!==a,l={year:c.season,member_id:d.member.id,player_id:r.playerId,team:d.member.team_name||d.member.display_name,player:r.name||`Player ${r.playerId}`,player_name:r.name||null,player_pos:r.position||null,player_team:r.nflTeam||null,team_snapshot:d.member.team_name||null,basis_round:r.standing.basisRound,basis_season:r.standing.basisSeason,keeper_year:r.standing.keeperYear,calculated_round:a,round_cost:Number.isFinite(i)?i:a,round_overridden:o,rules_season:c.rules?.effective_season??null,notes:e.notes.value.trim()};try{await S(`keepers`,l),v(o?`Saved ${l.player} at R${l.round_cost} (override)`:`Saved ${l.player} at R${l.round_cost}`),c.taken.set(`${c.season}:${r.playerId}`,!0),c.existing.push(l),c.rosters.delete(String(d.member.id)),d.step=`member`,d.member=null,d.pick=null,f(),t()}catch(e){n.disabled=!1,s.querySelector(`[data-ke-error]`).textContent=Le(e)}}}function Le(e){if(e?.code===`23505`)return`That player is already recorded as a keeper this season.`;let t=e?.message||`Could not save that keeper`;return/member_id|player_id|column/.test(t)?`Run keeper_rules_schema.sql then keeper_basis_correction.sql in Supabase to enable keeper entry.`:t}async function Re(e){let[n,r,i]=await Promise.all([t(),g().from(`keeper_rules`).select(`effective_season, max_keeper_seasons, cost_basis, round_adjustment, progression`).order(`effective_season`,{ascending:!1}),g().from(`keepers`).select(`year, member_id, player_id, player_name, team, player, round_cost`)]),a=i.error?[]:i.data||[],o=new Map;for(let t of a)t.player_id!=null&&Number(t.year)===Number(e)&&o.set(`${e}:${t.player_id}`,!0);return{season:Number(e),members:n,rules:P(r.error?[]:r.data||[],e),existing:a,taken:o,rosters:new Map,players:null}}async function ze(e,t){let n=String(t.id);if(e.rosters.has(n))return;if(!t.sleeper_user_id){e.rosters.set(n,{season:null,candidates:[],noLink:!0});return}let r=(await g().from(`sleeper_rosters`).select(`season, players, team_name`).eq(`sleeper_user_id`,t.sleeper_user_id).order(`season`,{ascending:!1}).limit(4)).data||[],i=r.find(e=>(e.players||[]).length)||r[0]||null,a=Array.isArray(i?.players)?i.players.map(String):[];if(!a.length){e.rosters.set(n,{season:i?.season??null,candidates:[],empty:!0});return}let[o,s]=await Promise.all([e.players?Promise.resolve(e.players):c().catch(()=>({})),g().from(`sleeper_draft_picks`).select(`season, player_id, round, pick_no, sleeper_user_id`).in(`player_id`,a)]);e.players=o;let l=s.error?[]:s.data||[],u=a.map(n=>{let r=o[n]||null,i=ae(l,n,{targetSeason:e.season}),a=ce(e.existing,{playerId:n,memberId:t.id,beforeSeason:e.season}),s=ie({config:e.rules,targetSeason:e.season,basisRound:i.round,basisSeason:i.season,priorKeeperSeasons:a});return{playerId:n,name:r?.n||null,position:r?.p||``,nflTeam:r?.t||``,basis:i,standing:s,alreadyKept:e.taken.has(`${e.season}:${n}`)}}),d={QB:0,RB:1,WR:2,TE:3};u.sort((e,t)=>(d[e.position]??9)-(d[t.position]??9)||String(e.name||e.playerId).localeCompare(String(t.name||t.playerId))),e.rosters.set(n,{season:i?.season??null,candidates:u})}function Be(e){return`
    <p class="ke-hint">Choose the member recording a keeper.</p>
    <div class="ke-members">
      ${e.members.map(t=>{let n=e.existing.filter(n=>Number(n.year)===e.season&&String(n.member_id)===String(t.id));return`
        <button type="button" class="ke-member" data-ke-member="${t.id}">
          <span class="ke-member-main">
            <strong>${a(t.display_name)}</strong>
            ${t.team_name?`<span class="muted tiny">${a(t.team_name)}</span>`:``}
          </span>
          <span class="ke-member-state">${n.length?`${n.length} recorded`:`<span class="muted">none yet</span>`}</span>
        </button>`}).join(``)}
    </div>`}function Ve(e,t){let n=e.rosters.get(String(t.member.id));return`
    <div class="ke-step-head">
      <button type="button" class="btn ghost small" data-ke-back>← Members</button>
      <div>
        <strong>${a(t.member.display_name)}</strong>
        ${n?.season?`<span class="muted tiny"> · ${a(n.season)} roster</span>`:``}
      </div>
    </div>
    ${n?``:`<p class="muted tiny">Reading the roster…</p>`}
    ${n?.noLink?`<p class="muted">${a(t.member.display_name)} is not linked to a
      Sleeper account, so there is no roster to choose from. An admin can link it
      on the Admin page.</p>`:``}
    ${n?.empty?`<p class="muted">No synced season has any players on this roster yet.
      Run <strong>Sync Sleeper</strong> on the Admin page.</p>`:``}
    ${n?.candidates?.length?`
      <label class="ke-search">
        <span class="sr-only">Search this roster</span>
        <input type="search" data-ke-search placeholder="Search ${a(t.member.display_name)}’s roster"
               value="${a(t.search)}" autocomplete="off">
      </label>
      <div class="ke-list" data-ke-list>${He(e,t)}</div>`:``}`}function He(e,t){let n=e.rosters.get(String(t.member.id)),r=t.search.trim().toLowerCase(),i=(n?.candidates||[]).filter(e=>!r||String(e.name||``).toLowerCase().includes(r)||String(e.position||``).toLowerCase()===r||String(e.nflTeam||``).toLowerCase()===r),o=[[`Available`,i.filter(e=>e.standing.state===`eligible`&&!e.alreadyKept)],[`Needs review`,i.filter(e=>e.standing.state===`review`&&!e.alreadyKept)],[`Unavailable`,i.filter(e=>e.alreadyKept||e.standing.state===`unavailable`||e.standing.state===`no-rules`)]];return i.length?o.filter(([,e])=>e.length).map(([t,n])=>`
    <div class="ke-group">
      <div class="ke-group-head">${a(t)}<span class="count">${n.length}</span></div>
      ${n.map(n=>Ue(n,t===`Unavailable`,e.season)).join(``)}
    </div>`).join(``):`<p class="muted tiny">Nobody on this roster matches that search.</p>`}function Ue(e,t,n){let r=e.name||`Player ${e.playerId}`,i=[e.position,e.nflTeam].filter(Boolean).join(` · `),o=e.alreadyKept?`Already recorded this season`:e.standing.state===`eligible`?`${e.standing.basisSeason} Draft R${e.standing.basisRound} · ${n} Keeper R${e.standing.calculatedRound} · ${e.standing.finalKeeperYear?`FINAL YEAR`:`Year ${e.standing.keeperYear} of ${e.standing.maxKeeperYears}`}`:e.standing.reason;return`
    <${t?`div`:`button type="button"`} class="ke-player ${t?`is-locked`:``}"
        ${t?``:`data-ke-player="${a(e.playerId)}"`}>
      <span class="ke-player-main">
        <span class="ke-player-name">${a(r)}</span>
        ${i?`<span class="ke-player-where">${a(i)}</span>`:``}
        <span class="ke-player-line">${a(o)}</span>
      </span>
      ${e.standing.calculatedRound!=null&&!e.alreadyKept?`<span class="ke-player-round">R${e.standing.calculatedRound}</span>`:``}
    </${t?`div`:`button`}>`}function We(e,t){let n=t.pick,r=n.standing,i=n.name||`Player ${n.playerId}`,o=r.calculatedRound;return`
    <div class="ke-step-head">
      <button type="button" class="btn ghost small" data-ke-back>← ${a(t.member.display_name)}’s roster</button>
    </div>
    <form data-ke-form class="ke-review">
      <div class="ke-review-who">
        <strong>${a(i)}</strong>
        <span class="muted tiny">${a([n.position,n.nflTeam].filter(Boolean).join(` · `))}</span>
        <span class="muted tiny">${a(t.member.display_name)}${t.member.team_name?` · ${a(t.member.team_name)}`:``} · ${e.season}</span>
      </div>

      <dl class="ke-facts">
        <div><dt>${a(r.basisSeason??`Previous season`)} DFL draft</dt><dd>${r.basisRound==null?`<span class="muted">not found</span>`:`Round ${r.basisRound}`}</dd></div>
        <div><dt>Keeper year</dt><dd>${r.keeperYear==null?`<span class="muted">—</span>`:`${r.keeperYear} of ${r.maxKeeperYears}${r.finalKeeperYear?` · final`:``}`}</dd></div>
        <div><dt>${a(e.season)} keeper cost</dt><dd>${o==null?`<span class="muted">not calculable</span>`:`Round ${o}`}</dd></div>
      </dl>

      ${r.basisRound==null?`<p class="ke-warn">${a(r.reason)}. Enter the keeper
        round yourself to record this one.${n.basis.otherSeasons.length?` For reference only, this league drafted them in
              ${a(n.basis.otherSeasons.map(e=>`${e.season} R${e.round}`).join(`, `))} —
              none of which is the ${a(r.basisSeason??``)} basis.`:``}</p>`:``}

      <label class="ke-field">
        <span>Keeper round</span>
        <input name="round" type="number" min="1" max="40" inputmode="numeric"
               value="${o??``}" required>
        <small class="muted tiny" data-ke-override>${o==null?`No calculated value — the round you enter is the record.`:`Calculated R${o}. Change it only to overrule the rules.`}</small>
      </label>

      <label class="ke-field">
        <span>Notes <span class="muted tiny">optional</span></span>
        <input name="notes" type="text" maxlength="120" autocomplete="off"
               placeholder="Why this was overruled, if it was">
      </label>

      <p class="ke-error" data-ke-error role="alert"></p>
      <div class="row-end">
        <button type="button" class="btn ghost small" data-ke-back>Back</button>
        <button type="submit" class="btn">Save keeper</button>
      </div>
    </form>`}var{BG:Ge,CARD:Ke,LINE:qe,INK:Je,MUTED:Ye,GOLD:Xe,ACCENT:Ze,BRAND_RED:Qe,BRAND_YELLOW:$e}=A;function et({season:e,members:t=[],keeperRows:n=[],players:r={},rules:i=null}){let a=Number(e),o=(n||[]).filter(e=>Number(e.year??e.season)===a),s=new Map(t.map(e=>[String(e.id),[]])),c=new Map;for(let e of t)for(let t of[e.team_name,e.display_name,...e.team_name_aliases||[]])if(t){let n=String(t).trim().toLowerCase(),r=String(e.id);c.set(n,c.has(n)&&c.get(n)!==r?null:r)}let l=e=>{let n=String(e||``).trim().toLowerCase();if(n.length<3)return null;let r=t.filter(e=>[e.display_name,e.team_name,...e.team_name_aliases||[]].some(e=>String(e||``).trim().toLowerCase().startsWith(n)));return r.length===1?String(r[0].id):null},u=[];for(let e of o){let t=e.member_id==null?null:String(e.member_id);if(!t||!s.has(t)){let n=String(e.team||``).trim().toLowerCase();t=c.get(n)||l(n)}t&&s.has(t)?s.get(t).push(e):u.push(e)}let d=i?.max_keeper_seasons??null,f=e=>{let t=e.player_id==null?null:r[String(e.player_id)],i=e.player_pos||t?.p||``,o=e.player_team||t?.t||``;return{id:e.player_id==null?``:String(e.player_id),position:i,name:e.player_name||e.player||`—`,where:[i,o].filter(e=>e&&e!==`FA`).join(` · `),round:e.round_cost==null?null:Number(e.round_cost),legacy:e.player_id==null,overridden:e.round_overridden===!0,tenure:e.player_id==null?null:se(n,{playerId:e.player_id,memberId:e.member_id,season:a,max:d})}},p=t.map(e=>({member:e.display_name||``,team:e.team_name||``,keepers:(s.get(String(e.id))||[]).map(f)}));return{season:a,rows:p,also:u.map(f),submitted:p.filter(e=>e.keepers.length).length,total:p.length,rulesLine:I(i)}}function J(e){return e?[`DFL ${e.season} keepers — ${e.submitted} of ${e.total} submitted`,...e.rows.map(e=>{let t=e.team||e.member;return e.keepers.length?`${t}: ${e.keepers.map(e=>{let t=e.round==null?``:` (R${e.round})`,n=e.tenure?.max?` yr ${e.tenure.year}/${e.tenure.max}`:``;return`${e.name}${t}${n}`}).join(`, `)}`:`${t}: no keeper submitted`})].join(`
`):``}function tt(e){return M(T(e))}function nt(e){if(!e||!e.total)return E({title:`DFL HQ — Keepers`,text:J(e),url:location.href})===`copied`?`Copied to the clipboard`:`Sharing…`;try{let t=tt(e);return j(t,`dfl-keepers-${e.season}.png`,{title:`DFL HQ — ${e.season} keepers`,text:J(e)})===`saved`?`Saved the keeper board to your downloads`:`Sharing…`}catch(t){return console.warn(`keeper board: falling back to text`,t),E({title:`DFL HQ — ${e.season} keepers`,text:J(e),url:location.href})===`copied`?`Copied to the clipboard`:`Sharing…`}}var Y=null;async function X(e){let i=u(e,`keepers`),a=y(e,`keeper-season`),[s,d,f]=await Promise.all([x(`keepers`,{order:`team`,asc:!0}),t().catch(()=>[]),D().catch(()=>null)]),_=await g().from(`keeper_rules`).select(`effective_season, max_keeper_seasons, cost_basis, round_adjustment, progression`).then(e=>e.error?[]:e.data||[],()=>[]);if(!s.length){e.innerHTML=`
      <header class="page-head"><h1>Keepers</h1></header>
      <div data-advisor-host></div>
      <div id="keeper-body">
        ${p(`No keepers recorded yet.`)}
        ${o()?`<div class="row-end ke-actions">
           <button type="button" class="btn" data-keeper-entry>Add keeper</button>
           ${r(`keepers`,`Add by hand`)}
         </div>`:``}
      </div>`,n(e.querySelector(`#keeper-body`),()=>X(e)),e.addEventListener(`click`,t=>{t.target.closest(`[data-keeper-entry]`)&&Ie({season:f?.seasonContext?.decisionSeason||f?.season||new Date().getFullYear(),onSaved:()=>X(e)})}),rt(e);return}let S=ee(s,f?.seasonContext,i===`fresh`?null:i===`update`?Y:b(m()?.id,a)?.year),C=S.years;Y=S.selected,e.innerHTML=`
    <header class="page-head">
      <h1>Keepers</h1>
      <p class="page-sub" id="keeper-count"></p>
    </header>

    <div data-advisor-host></div>

    <h2 class="section-title">League keepers</h2>
    <div class="tabs" id="year-tabs">
      ${C.map(e=>`<button data-year="${e}" class="${e===Y?`on`:``}">${e}</button>`).join(``)}
    </div>
    <div id="keeper-body"></div>
  `;let w=e.querySelector(`#keeper-body`),T=e.querySelector(`#keeper-count`),E=()=>{let e=s.filter(e=>e.year===Y),t=h(e,`team`).size;T.textContent=e.length?`${Y} · ${e.length} keeper${e.length===1?``:`s`} across ${t} team${t===1?``:`s`}`:`${Y} · nothing recorded`;let n=P(_,Y)?.max_keeper_seasons??F.max_keeper_seasons;w.innerHTML=pt(e,n,d)+`<div class="row-end ke-actions">
           <button type="button" class="btn ghost small" data-keeper-share>Share keeper board</button>
           ${o()?`<button type="button" class="btn" data-keeper-entry>Add keeper</button>
             ${r(`keepers`,`Add by hand`,{year:Y})}`:``}
         </div>`};e.querySelector(`#year-tabs`).addEventListener(`click`,t=>{let n=t.target.closest(`button[data-year]`);n&&(Y=Number(n.dataset.year),l(m()?.id,a,{year:Y}),e.querySelectorAll(`#year-tabs button`).forEach(e=>e.classList.toggle(`on`,Number(e.dataset.year)===Y)),E())}),n(w,()=>X(e)),e.addEventListener(`click`,t=>{t.target.closest(`[data-keeper-entry]`)&&Ie({season:Y,onSaved:()=>X(e)})});let O=null;(async()=>{try{let e=await t(),n=s.filter(e=>e.player_id!=null).map(e=>String(e.player_id)),r=s.some(e=>e.player_id!=null&&!e.player_pos)&&n.length?await c().catch(()=>({})):{},i=await g().from(`keeper_rules`).select(`effective_season, max_keeper_seasons, cost_basis, round_adjustment, progression`);O={members:e,players:r,ruleSets:i.error?[]:i.data||[]}}catch{O={members:[],players:{},ruleSets:[]}}})(),e.addEventListener(`click`,e=>{if(!e.target.closest(`[data-keeper-share]`))return;if(!O){v(`Still reading the league — try again in a moment`);return}let t=et({season:Y,members:O.members,keeperRows:s,players:O.players,rules:P(O.ruleSets,Y)});v(nt(t))}),E(),rt(e)}async function rt(e){let t=e.querySelector(`[data-advisor-host]`);if(!t)return;let n=m();if(!n){t.innerHTML=Z(Q({state:`no-member`}));return}if(!n.sleeper_user_id){t.innerHTML=Z(Q({state:`no-sleeper-id`,member:n}),n);return}t.innerHTML=Z(`<p class="muted tiny">Reading your roster, last season and the draft board…</p>`,n);let r;try{r=await at(n)}catch(e){t.innerHTML=Z(`<p class="muted tiny">Could not read your roster. ${a(e.message||``)}</p>`,n);return}t.innerHTML=Z(Q(r),n),await it(t,r,n)}async function it(e,t,n){let r=t?.context?.targetSeason;if(!r||!e)return;let i=null;try{i=await ue(r)}catch{return}if(!i)return;e.parentElement?.querySelectorAll(`[data-keeper-self-host]`).forEach(e=>e.remove());let a=document.createElement(`div`);a.dataset.keeperSelfHost=`1`,e.insertAdjacentElement(`afterend`,a);let o=async()=>{let e=[];try{e=await de(r,i.member_id)}catch{e=[]}let n=fe(t.candidates||[]);return a.innerHTML=he({season:r,status:i,mine:e,options:n,keeperRows:t.keeperRows||[],maxKeeperSeasons:t.rules?.max_keeper_seasons??F.max_keeper_seasons}),n},s=await o();ge(a,{season:r,memberId:i.member_id,options:s,onSaved:async()=>{try{i=await ue(r)||i}catch{}await o(),X(document.getElementById(`view`)||document.body)}})}async function at(e){let t=e.sleeper_user_id,[n,r,a,o]=await Promise.all([g().from(`sleeper_rosters`).select(`season, players, team_name, synced_at`).eq(`sleeper_user_id`,t).order(`season`,{ascending:!1}).limit(4),g().from(`sleeper_leagues`).select(`season, max_keepers, status, scoring_settings`).order(`season`,{ascending:!1}).limit(1),g().from(`keeper_rules`).select(`effective_season, max_keeper_seasons, cost_basis, round_adjustment, progression, updated_at`).order(`effective_season`,{ascending:!1}),g().from(`keepers`).select(`year, member_id, player_id, player_name, team, player, round_cost`)]),s=n.data||[],l=s.find(e=>(e.players||[]).length)||s[0]||null,u=(r.data||[])[0]||null,d=r.error?null:u?.max_keepers??null,p=r.error?null:u?.scoring_settings||null,m=(await D().catch(()=>null))?.seasonContext?.decisionSeason??u?.season??null,h=N(m),_=a.error?[]:a.data||[],v=P(_,m),y=o.error?[]:o.data||[],b=Array.isArray(l?.players)?l.players.map(String):[],x=((h.draftBasisSeason==null?{data:[]}:await g().from(`sleeper_rosters`).select(`roster_id`).eq(`season`,h.draftBasisSeason)).data||[]).length||null,S=O(p),[C,w,T,ee]=await Promise.all([b.length?c().catch(()=>({})):Promise.resolve({}),b.length?g().from(`sleeper_draft_picks`).select(`season, player_id, round, pick_no, sleeper_user_id`).in(`player_id`,b):Promise.resolve({data:[]}),b.length&&p?f(h.productionSeason).catch(()=>({data:{},fetchedAt:0})):Promise.resolve({data:{},fetchedAt:0}),b.length?i(h.marketSeason,S).catch(()=>({data:[],fetchedAt:0})):Promise.resolve({data:[],fetchedAt:0})]),E=T.data||{},k=p?te({stats:E,players:C,scoringSettings:p}):new Map,ne=p?re({playerIds:b,stats:E,players:C,scoringSettings:p}):new Map,A=new Map;for(let e of b){let t=k.get(e),n=ne.get(e);t?A.set(e,{...t,games:n?.games??null}):n?.points!=null&&A.set(e,{...n,positionRank:null,label:null})}let j=be(ee.data||[],{leagueSize:x,scoringFormat:S,season:h.marketSeason}),M=j.length?z(j):B;return{...Fe({member:e,sleeperUserId:t,roster:l,players:C,draftPicks:w.error?[]:w.data||[],rules:v,targetSeason:m,keeperRows:y,maxKeepers:d,market:M,production:A.size?A:V}),needsDraftSync:!!w.error,needsRulesMigration:!!a.error,needsScoring:!p,leagueSize:x,scoringFormat:S,leagueSeason:u?.season??null,rosterSeason:l?.season??null}}function Z(e,t){return`
    <section class="card keeper-advisor" data-collapse="keeper-advisor"
             data-collapse-title="Keeper advisor"${t?` data-collapse-badge="${a(t.display_name)}"`:``}>
      ${e}
    </section>`}function Q(e){if(e.state===`no-member`)return`<p class="muted">Pick your name in the top right and this will show your
      own keeper options.</p>`;if(e.state===`no-sleeper-id`)return`<p class="muted">${a(e.member.display_name)} is not linked to a Sleeper
      account yet, so there is no roster to read. An admin can link it on the
      Admin page.</p>`;if(e.state===`no-roster`)return`<p class="muted">No roster has been synced for you yet. An admin can run
      <strong>Sync Sleeper</strong> on the Admin page.</p>`;if(e.state===`no-players`)return`<p class="muted">No synced season has any players on your roster yet. An
      admin can run <strong>Sync Sleeper</strong> on the Admin page.</p>`;let{candidates:t,counts:n,rules:r,context:i,shortlist:o,market:s}=e,c=t[0]?.standing===`eligible`?t[0]:null,l=+!!c,u=t.slice(l,o),d=t.slice(o);return`
    ${ot(c,t,e)}

    ${ct(r,i)}
    ${lt(s)}

    <ol class="ka-list" start="${l+1}" ${u.length?``:`hidden`}>
      ${u.map((e,n)=>dt(e,l+n+1,t)).join(``)}
    </ol>

    ${d.length?`
      <div class="ka-more" data-collapse="keeper-compare" data-collapse-default="folded"
           data-collapse-title="Compare all ${n.total}"
           data-collapse-badge="${d.length} more">
        ${ft(t,i)}
      </div>`:``}

    ${ut(e).map(e=>`<p class="ka-blocker">${e}</p>`).join(``)}`}function ot(e,t,n){if(!e)return``;let r=Oe(e,t),i=r.find(e=>st.has(e))||null,o=r.filter(e=>e!==i),s=je(e);return`
    <div class="ka-lead-card">
      ${i?`<span class="ka-headline">${a(i)}</span>`:``}
      <p class="ka-lead-who"><strong>${a(e.name||`Player ${e.playerId}`)}</strong>
        <span class="ka-where">${a([e.position,e.nflTeam].filter(Boolean).join(` · `))}</span></p>
      <dl class="ka-facts">
        ${s.map(e=>`<div><dt>${a(e.label)}</dt><dd>${a(e.value)}</dd></div>`).join(``)}
      </dl>
      <p class="ka-why-long">${a(Me(e))}</p>
      ${o.length?`<span class="ka-badges">${o.map(e=>`<span class="pill tiny ${$.has(e)?`is-call`:``}">${a(e)}</span>`).join(``)}</span>`:``}
    </div>`}var st=new Set([q.BEST_VALUE,q.BEST_PLAYER,q.SAFE_CHOICE,q.FINAL_YEAR,q.VALUE_PLAY]),$=new Set([...st,q.POOR_VALUE]);function ct(e,t){let n=I(e);return n?`<p class="ka-rules">${a(t.targetSeason??``)} keeper rules ·
    ${a(n)}</p>`:``}function lt(e){if(!e?.available)return``;let t=e.freshness;return`<p class="ka-source ${t?.stale?`is-stale`:``}">${a(e.source||`Market`)}
    ${e.scoringFormat?`· ${a(e.scoringFormat.replace(`_`,` `))}`:``}
    ${t?.label?`· ${a(t.label)}`:``}</p>`}function ut(e){let{context:t,rules:n}=e,r=[];return e.needsRulesMigration?r.push(`Keeper rules are not switched on yet. Run
      <strong>keeper_rules_schema.sql</strong> in the Supabase SQL editor.`):n||r.push(`No keeper rules are configured for ${a(t.targetSeason??`this season`)},
      so no keeper cost is shown.`),e.needsDraftSync&&r.push(`Draft rounds are missing. Run <strong>sleeper_draft_schema.sql</strong>,
      then <strong>Sync Sleeper</strong>.`),e.needsScoring&&r.push(`This league's scoring settings have not been synced, so
      ${a(t.productionSeason)} points cannot be worked out. Run
      <strong>Sync Sleeper</strong> on the Admin page.`),r}function dt(e,t,n){let r=Oe(e,n),i=e.name||`Player ${e.playerId}`,o=[e.position,e.nflTeam].filter(Boolean).join(` · `),s=e.keeperCost==null?`<span class="ka-cost none" title="${e.standing===`unavailable`?`Not eligible under the configured rules`:`No ${e.basisSeason??`previous season`} draft round on record`}">—</span>`:`<span class="ka-cost">R${e.keeperCost}</span>`;return`
    <li class="ka-row ${e.class===H.UNKNOWN?`is-unknown`:``} ${e.standing===`unavailable`?`is-unavailable`:``}">
      <span class="ka-n" aria-hidden="true">${t}</span>
      <span class="ka-main">
        <span class="ka-name">${a(i)}</span>
        ${o?`<span class="ka-where">${a(o)}</span>`:``}
        <span class="ka-why">${je(e).map(e=>`<span class="ka-fact"><b>${a(e.label)}</b> ${a(e.value)}</span>`).join(``)}</span>
        ${r.length?`<span class="ka-badges">${r.map(e=>`<span class="pill tiny ${$.has(e)?`is-call`:``}">${a(e)}</span>`).join(``)}</span>`:``}
      </span>
      ${s}
    </li>`}function ft(e,t){let n=e.map(Ne),r=(e,t=0)=>e==null?`—`:Number(e).toFixed(t);return`
    <div class="ka-table-wrap">
      <table class="ka-table">
        <thead>
          <tr>
            <th>Player</th><th>Pos</th>
            <th class="num">${a(t.productionSeason)} Pts</th>
            <th>${a(t.productionSeason)} Finish</th>
            <th class="num">${a(t.draftBasisSeason)} Draft</th>
            <th class="num">${a(t.targetSeason)} Keeper</th>
            <th class="num">${a(t.marketSeason)} ADP</th>
            <th class="num">${a(t.marketSeason)} Exp.</th>
            <th class="num">Value</th>
            <th>Keeper year</th>
          </tr>
        </thead>
        <tbody>
          ${n.map(e=>`
            <tr class="${e.standing===`unavailable`?`is-unavailable`:``}">
              <td>${a(e.player)}</td>
              <td>${a(e.position)}</td>
              <td class="num">${r(e.productionPoints,1)}</td>
              <td>${a(e.positionFinish||`—`)}</td>
              <td class="num">${e.basisRound==null?`—`:`R${e.basisRound}`}</td>
              <td class="num">${e.keeperRound==null?`—`:`R${e.keeperRound}`}</td>
              <td class="num">${r(e.marketAdp,1)}</td>
              <td class="num">${e.expectedRound==null?`—`:`R${e.expectedRound}`}</td>
              <td class="num ${e.roundValue!=null&&e.roundValue>0?`is-plus`:``}">${e.roundValue==null?`—`:e.roundValue>0?`+${e.roundValue}`:e.roundValue}</td>
              <td>${e.keeperYear!=null&&e.maxKeeperYears!=null?`${e.keeperYear} of ${e.maxKeeperYears}`:`—`}</td>
            </tr>`).join(``)}
        </tbody>
      </table>
    </div>`}function pt(e,t,n){let r=w(`keepers`,e);return r.length?`
    <div class="card keepcard">
      <div class="kp-head" aria-hidden="true">
        <span>Team</span><span>Keeper</span><span>Held</span><span class="kp-r">Round</span>
      </div>
      ${[...h(r,`team`).entries()].sort((e,t)=>e[0].localeCompare(t[0])).map(([e,r])=>r.map((r,i)=>`
        <div class="kp-row ${i===0?`kp-new`:``} ${d(`keepers`,r)}">
          <span class="kp-team">${i===0?a(_(e,n,{member_id:r.member_id})):``}</span>
          <span class="kp-player">
            ${a(r.player)}
            ${r.notes?`<span class="kp-note">${a(r.notes)}</span>`:``}
          </span>
          ${mt(r,t)}
          <span class="kp-cost ${r.round_cost==null?`none`:``}">${r.round_cost==null?`—`:`${a(r.round_cost)}`}</span>
          ${s(`keepers`,r,{compact:!0})}
        </div>`).join(``)).join(``)}
    </div>`:p(`No keepers for this year.`)}function mt(e,t){let n=Number(e.keeper_year),r=Number(e.year);if(!Number.isFinite(n)||n<1)return`<span class="kp-held none">—</span>`;let i=Number.isFinite(r)?r-n+1:null,o=Math.max(0,(t??F.max_keeper_seasons)-n);return`
    <span class="kp-held">
      ${i==null?``:`<span class="kp-since">${a(i)}</span>`}
      <span class="kp-left ${o===0?`is-final`:``}">${o===0?`final`:`${o} left`}</span>
    </span>`}export{X as render};