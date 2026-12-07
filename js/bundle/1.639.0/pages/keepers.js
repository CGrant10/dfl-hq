import{Bn as e,Br as t,F as n,I as r,Kt as i,L as a,Mn as o,N as s,On as c,P as l,Qn as u,R as d,Rr as f,Wr as p,Yr as m,Yt as h,Z as g,fn as _,hn as v,mn as y,tn as b}from"../app-core-tWeMkxhk.js";import{D as x,T as S,aa as C,ea as w,ia as T,na as ee,ta as E,v as D,w as O,x as k}from"../home-core-DjPOKYHp.js";import{a as A,c as j,d as M,f as N,i as P,l as F,n as I,s as L,u as te}from"../keeper-rules-iB5MCYxx.js";var ne=/keeper_self_status|keeper_set_self|keeper_clear_self|does not exist|not find the function|schema cache/i;async function re(e){try{let{data:t,error:n}=await c().rpc(`keeper_self_status`,{target_season:Number(e)});if(n)throw n;return(Array.isArray(t)?t[0]:t)||null}catch(e){if(ne.test(e?.message||``))return null;throw e}}async function ie(e,t){if(!t)return[];let{data:n,error:r}=await c().from(`keepers`).select(`id,player_id,player_name,player_pos,player_team,round_cost,basis_round,basis_season,self_submitted,created_at`).eq(`year`,Number(e)).eq(`member_id`,t).order(`created_at`,{ascending:!1});if(r)throw r;return n||[]}function ae(e=[]){return e.filter(e=>e.standing===`eligible`&&e.keeperCost!=null)}function oe(e){return`${e.basisSeason&&e.basisRound?`${e.basisSeason} R${e.basisRound}`:`no draft round`} → R${e.keeperCost}`}function se(e){if(!e||!e.max)return``;let n=Array.from({length:e.max},(t,n)=>`<i class="${n<e.year?`is-used`:``}"></i>`).join(``),r=e.left===0?`final season`:`${e.left} season${e.left===1?``:`s`} left`;return`<span class="ks-tenure ${e.final?`is-final`:``}">
    <span class="ks-pips" aria-hidden="true">${n}</span>
    <b>Year ${e.year}/${e.max}</b>
    <em>${t(r)}${e.firstSeason?` · kept since ${e.firstSeason}`:``}</em>
  </span>`}function ce(e,n,{keeperRows:r=[],maxKeeperSeasons:i=null,memberId:a=null}={}){return e.length?`<ul class="ks-mine">${e.map(e=>{let o=F(r,{playerId:e.player_id,memberId:a,season:n,max:i});return`
    <li>
      <div class="ks-line">
        <strong>${t(e.player_name||e.player_id)}</strong>
        ${e.player_pos?`<span class="ks-pos">${t(e.player_pos)}</span>`:``}
        <span class="ks-cost">R${e.round_cost??`—`}</span>
      </div>
      ${se(o)}
      <div class="ks-line ks-sub">
        ${e.basis_season&&e.basis_round?`<span class="ks-basis">from ${e.basis_season} R${e.basis_round}</span>`:``}
        ${e.self_submitted===!1?`<span class="ks-basis">entered by the commissioner &middot; you can change it</span>`:``}
      </div>
    </li>`}).join(``)}</ul>`:`<p class="ks-none">You have not chosen a keeper for ${n} yet.</p>`}function le({season:e,status:n,mine:r=[],options:i=[],keeperRows:a=[],maxKeeperSeasons:o=null}){if(!n)return``;let s=n.member_id?g(n.member_id):null,c=!!n.needs_pin&&!s;if(!n.member_id)return`<section class="card keeper-self"><div class="card-body">
      <h3 class="card-heading">Your ${e} keeper</h3>
      <p class="muted">Pick your name in the top right to choose your keeper.</p>
    </div></section>`;if(n.locked)return`<section class="card keeper-self is-locked"><div class="card-body">
      <h3 class="card-heading">Your ${e} keeper</h3>
      ${ce(r,e,{keeperRows:a,maxKeeperSeasons:o,memberId:n.member_id})}
      <p class="ks-locked">Keepers for ${e} are locked. Ask the commissioner if
        something is wrong.</p>
    </div></section>`;let l=Number(n.max_keepers)||1,u=Number(n.used_slots)||0;return`<section class="card keeper-self"><div class="card-body">
    <h3 class="card-heading">Your ${e} keeper</h3>
    ${ce(r,e,{keeperRows:a,maxKeeperSeasons:o,memberId:n.member_id})}

    ${i.length?`
      <form class="ks-form" data-keeper-self-form autocomplete="off">
        <label for="ks-player">${u>=l&&l===1?`Change to`:`Keep`}</label>
        <select id="ks-player" name="player" required>
          <option value="">Choose a player…</option>
          ${i.map(e=>`
            <option value="${t(e.playerId)}"
                    data-name="${t(e.name||``)}"
                    data-pos="${t(e.position||``)}"
                    data-team="${t(e.nflTeam||``)}">
              ${t(e.name||e.playerId)}${e.position?` (${t(e.position)})`:``} — ${t(oe(e))}
            </option>`).join(``)}
        </select>

        ${c?`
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
      ${l>1?`<p class="muted tiny">The league allows ${l} keepers.
        Choosing more than that replaces your oldest.</p>`:``}
    `:`
      <p class="muted tiny">None of the players on your roster can be priced automatically
        yet - the ${e-1} draft round is missing for them. The commissioner enters
        those by hand.</p>`}
  </div></section>`}function ue(e,{season:t,memberId:n=null,options:r=[],onSaved:i=()=>{}}={}){if(!e)return;let a=new Map(r.map(e=>[String(e.playerId),e])),o=(e,t)=>{let n=e.querySelector(`[data-keeper-self-error]`);n?n.textContent=t:m(t,!0)};e.addEventListener(`submit`,async e=>{let r=e.target.closest(`[data-keeper-self-form]`);if(!r)return;e.preventDefault();let s=r.querySelector(`button[type="submit"]`),l=r.querySelector(`[data-keeper-self-error]`);l&&(l.textContent=``);let u=r.player?.value,d=a.get(String(u));if(!d){o(r,`Choose a player first.`);return}s.disabled=!0;try{let{error:e}=await c().rpc(`keeper_set_self`,{target_season:Number(t),pick_player_id:String(d.playerId),pick_name:d.name||null,pick_pos:d.position||null,pick_nfl_team:d.nflTeam||null,attempted_pin:r.pin?.value||g(n)||null});if(e)throw e;m(`${d.name||`Your keeper`} saved`),i()}catch(e){s.disabled=!1,o(r,e?.message||`That could not be saved.`)}}),e.addEventListener(`click`,async e=>{let r=e.target.closest(`[data-keeper-self-clear]`);if(!r)return;let a=r.closest(`[data-keeper-self-form]`);if(confirm(`Remove your ${t} keeper?`)){r.disabled=!0;try{let{error:e}=await c().rpc(`keeper_clear_self`,{target_season:Number(t),attempted_pin:a?.pin?.value||g(n)||null});if(e)throw e;m(`Your keeper was removed`),i()}catch(e){r.disabled=!1,o(a,e?.message||`That could not be removed.`)}}})}var de=900;function fe(e,t){let n=Number(e),r=Number(t);return!Number.isFinite(n)||n<=0||!Number.isFinite(r)||r<2?null:Math.ceil(n/r)}function pe(e,t){let n=e=>e==null||e===``?NaN:Number(e),r=n(e),i=n(t);return!Number.isFinite(r)||!Number.isFinite(i)?null:r-i}function R(e){return e==null?null:e===0?`0 rounds`:`${e>0?`+`:`−`}${Math.abs(e)} ${Math.abs(e)===1?`round`:`rounds`}`}function me(e=[],{leagueSize:t,scoringFormat:n=`ppr`,season:r=null}={}){let i=`adp_${n}`,a=r?`Sleeper ADP · ${r}`:`Sleeper ADP`,o=[];for(let t of e||[]){if(!t||t.player_id==null)continue;let e=String(t.player?.position||``).toUpperCase();if(!E(e))continue;let n=Number(t.stats?.[i]);if(!Number.isFinite(n)||n<=0||n>=de)continue;let r=Number(t.last_modified??t.updated_at);o.push({playerId:String(t.player_id),position:e,adp:n,updatedMs:Number.isFinite(r)?r:null})}o.sort((e,t)=>e.adp-t.adp||e.playerId.localeCompare(t.playerId));let s=new Map;return o.map((e,r)=>{let i=(s.get(e.position)||0)+1;return s.set(e.position,i),{playerId:e.playerId,rank:r+1,positionRank:i,adp:e.adp,projectedRound:fe(e.adp,t),position:e.position,source:a,scoringFormat:n,updatedAt:e.updatedMs?new Date(e.updatedMs).toISOString():null}})}function he(e,{now:t=Date.now(),staleAfterDays:n=4}={}){let r=e?Date.parse(e):NaN;if(!Number.isFinite(r))return{updatedAt:null,ageDays:null,stale:!1,unknown:!0,label:null};let i=Math.floor((Number(t)-r)/864e5),a=new Date(r).toLocaleDateString(void 0,{month:`short`,day:`numeric`});return{updatedAt:e,ageDays:i,unknown:!1,stale:i>=n,label:i>=n?`Updated ${a} · may be stale`:`Updated ${a}`}}function z(e=[],{now:t=Date.now()}={}){let n=new Map;for(let t of e)t&&t.playerId!=null&&n.set(String(t.playerId),t);let r=e[0]||null;return{available:n.size>0,get:e=>n.get(String(e))||null,source:r?.source||null,scoringFormat:r?.scoringFormat||null,updatedAt:r?.updatedAt||null,freshness:he(r?.updatedAt||null,{now:t}),size:n.size}}var B=z([]),V=new Map,H={KNOWN:`cost-known`,NO_COST:`cost-unknown`,NO_ROUND:`no-prior-round`,UNKNOWN:`unknown-player`},U={QB:12,RB:24,WR:30,TE:12};function ge(e){if(e==null||e===``)return null;let t=Number(e);return Number.isFinite(t)&&t>=1?t:null}function _e(e,t){let n=U[String(e||``).toUpperCase()],r=ge(t);return!n||r==null?!1:r<=n}function ve({playerIds:e=[],players:t={},draftPicks:n=[],sleeperUserId:r=null,rules:i=null,targetSeason:a=null,keeperRows:o=[],memberId:s=null,market:c=B,production:l=V}){let u=A(a);return e.map(String).filter(e=>{let n=t[e];return!n||E(n.p)}).map(e=>{let d=t[e]||null,f=c.get(e),p=l.get?.(e)||null,m=d?.n||null,h=d?.p||``,g=d?.t||``,_=d?!g||g===`FA`:!1,v=M(n,e,{targetSeason:a}),y=n.find(t=>t&&String(t.player_id)===e&&Number(t.season)===u.draftBasisSeason)||null,b=y&&r!=null?String(y.sleeper_user_id)===String(r):null,x=te(o,{playerId:e,memberId:s,beforeSeason:a}),S=j({config:i,targetSeason:a,basisRound:v.round,basisSeason:v.season,priorKeeperSeasons:x}),C;C=d?S.state===`eligible`?H.KNOWN:v.round==null?H.NO_ROUND:H.NO_COST:H.UNKNOWN;let w=f?.projectedRound??null,T=pe(S.calculatedRound,w);return{playerId:e,name:m,position:h,nflTeam:g,freeAgent:_,basisRound:v.round,basisSeason:v.season,basisFound:v.found,basisReason:v.reason,basisOtherSeasons:v.otherSeasons,draftedByMe:b,draftPickNo:y?Number(y.pick_no):null,priorKeeperSeasons:x,class:C,keeperCost:S.calculatedRound,keeperYear:S.keeperYear,maxKeeperYears:S.maxKeeperYears,finalKeeperYear:S.finalKeeperYear,standing:S.state,standingReason:S.reason,reviewNeeded:S.reviewNeeded,productionSeason:u.productionSeason,productionPoints:p?.points??null,productionGames:p?.games??null,positionRank:p?.positionRank??null,positionFinish:p?.label??null,strongProduction:_e(h,p?.positionRank),marketSeason:u.marketSeason,marketAdp:f?.adp??null,marketRank:f?.rank??null,marketPositionRank:f?.positionRank??null,marketProjectedRound:w,strongMarket:_e(h,f?.positionRank),roundValue:T,roundValueLabel:R(T),atFloor:S.calculatedRound!=null&&S.calculatedRound<=1}})}function ye(e=[],t=B){let n=e.some(e=>e.productionPoints!=null),r=t.available&&e.some(e=>e.marketProjectedRound!=null);return n&&r?{level:1,name:`full`,hasProduction:n,hasMarket:r}:n?{level:2,name:`no-market`,hasProduction:n,hasMarket:r}:r?{level:3,name:`no-production`,hasProduction:n,hasMarket:r}:{level:4,name:`facts-only`,hasProduction:n,hasMarket:r}}var be=4,xe=24;function W(e,t){let n=ge(t);if(n==null)return 0;let r=U[String(e||``).toUpperCase()]||0;if(!r)return 0;let i=r-n+1;return i<=0?0:Math.round(i/r*xe)}function G(e){return(e.roundValue==null?0:e.roundValue*be)+W(e.position,e.positionRank)+W(e.position,e.marketPositionRank)}function Se(e=[]){let t=e=>e.standing===`unavailable`?3:e.class===H.KNOWN?0:e.class===H.UNKNOWN?2:1;return[...e].sort((e,n)=>t(e)-t(n)||(e.freeAgent===n.freeAgent?G(n)-G(e)||(e.keeperCost!=null&&n.keeperCost!=null&&e.keeperCost!==n.keeperCost?n.keeperCost-e.keeperCost:String(e.name||e.playerId).localeCompare(String(n.name||n.playerId))):e.freeAgent?1:-1))}var K={BEST_VALUE:`BEST VALUE`,BEST_PLAYER:`BEST PLAYER`,SAFE_CHOICE:`SAFE CHOICE`,VALUE_PLAY:`VALUE PLAY`,FINAL_YEAR:`FINAL-YEAR VALUE`,POOR_VALUE:`POOR VALUE`,LIMIT_REACHED:`Keeper limit reached`,NEEDS_REVIEW:`Needs review`,RETURNING:`You drafted them`,ACQUIRED:`Acquired, not drafted`,NOT_ON_NFL:`Not on an NFL roster`,UNKNOWN_ID:`Not in the Sleeper player list`};function Ce(e,t=[]){if(e.class===H.UNKNOWN)return[K.UNKNOWN_ID];let n=[],r=t.filter(e=>e.standing===`eligible`),i=r.filter(e=>e.roundValue!=null).filter(e=>e.roundValue>=2&&e.strongProduction);i.length&&e.playerId===Te(i,e=>-(e.roundValue*1e3+G(e)))&&n.push(K.BEST_VALUE);let a=r.filter(e=>e.marketRank!=null||e.positionRank!=null);return e.standing===`eligible`&&a.length>1&&e.playerId===Te(a,we)&&n.push(K.BEST_PLAYER),e.standing===`eligible`&&e.strongProduction&&e.strongMarket&&e.roundValue!=null&&(e.roundValue>0||e.atFloor&&e.roundValue>=0)&&n.push(K.SAFE_CHOICE),e.standing===`eligible`&&e.roundValue!=null&&e.roundValue>=2&&!e.strongProduction&&n.push(K.VALUE_PLAY),e.standing===`eligible`&&e.finalKeeperYear&&e.roundValue!=null&&e.roundValue>0&&n.push(K.FINAL_YEAR),e.standing===`eligible`&&e.roundValue!=null&&e.roundValue<0&&!e.atFloor&&!e.strongProduction&&n.push(K.POOR_VALUE),e.standing===`unavailable`&&n.push(K.LIMIT_REACHED),e.reviewNeeded&&n.push(K.NEEDS_REVIEW),e.draftedByMe===!0&&n.push(K.RETURNING),e.draftedByMe===!1&&n.push(K.ACQUIRED),e.freeAgent&&n.push(K.NOT_ON_NFL),n}function we(e){if(e.marketRank!=null)return e.marketRank;let t=W(e.position,e.positionRank);return t?1e3-t:9999}function Te(e,t){let n=null,r=1/0;for(let i of[...e].sort((e,t)=>String(e.playerId).localeCompare(String(t.playerId)))){let e=t(i);e<r&&(r=e,n=i)}return n?.playerId??null}function Ee(e){if(e.class===H.UNKNOWN)return[{label:`Player`,value:K.UNKNOWN_ID}];let t=[];return e.productionPoints!=null&&t.push({label:`${e.productionSeason} performance`,value:`${e.productionPoints.toFixed(1)} DFL pts${e.positionFinish?` · ${e.positionFinish}`:``}`}),t.push({label:`${e.basisSeason??`Previous`} DFL draft`,value:e.basisRound==null?`Not found — needs review`:`Round ${e.basisRound}`}),e.keeperCost==null?e.standing===`unavailable`&&t.push({label:`Keeper`,value:e.standingReason}):t.push({label:`${e.marketSeason??``} keeper`.trim(),value:`Round ${e.keeperCost}${e.keeperYear!=null&&e.maxKeeperYears!=null?` · Year ${e.keeperYear} of ${e.maxKeeperYears}`:``}`}),e.marketAdp!=null&&t.push({label:`${e.marketSeason} market`,value:`ADP ${ke(e.marketAdp)}${e.marketProjectedRound==null?``:` · Expected Round ${e.marketProjectedRound}`}`}),e.roundValueLabel&&t.push({label:`Draft value`,value:e.roundValueLabel}),t}function De(e){if(e.class===H.UNKNOWN)return`This id is not in the Sleeper player list, so nothing can be said about them.`;if(e.standing===`unavailable`)return e.standingReason;if(e.reviewNeeded)return`${e.basisReason} — a commissioner can enter the keeper round to record this one.`;let t=[];if(e.productionPoints!=null){let n=U[String(e.position||``).toUpperCase()]||0,r=e.positionFinish?` (${e.positionFinish})`:``;t.push(e.strongProduction?e.positionRank<=Math.ceil(n/2)?`Strong ${e.productionSeason} production${r}`:`A startable ${e.productionSeason}${r}`:`A quieter ${e.productionSeason}${r}`)}if(e.marketProjectedRound!=null&&t.push(`an expected Round ${e.marketProjectedRound} price in ${e.marketSeason}`),e.keeperCost!=null&&t.push(`a Round ${e.keeperCost} keeper cost`),!t.length)return e.standingReason;let n=t.length===1?t[0]:`${t.slice(0,-1).join(`, `)} and ${t.at(-1)}`;return e.roundValue!=null&&e.roundValue>0?`${n} — ${R(e.roundValue)} of draft value.`:e.roundValue===0?e.atFloor?`${n} — the cheapest a keeper can cost under these rules.`:`${n} — keeping them costs exactly what drafting them would.`:e.roundValue!=null&&e.roundValue<0?`${n} — ${R(e.roundValue)}: the keeper is the more expensive way to get them.`:e.marketProjectedRound==null?`${n}. No market price for ${e.marketSeason} yet, so this is not a value claim.`:`${n}.`}function Oe(e){return{player:e.name||`Player ${e.playerId}`,position:e.position,nflTeam:e.nflTeam,productionSeason:e.productionSeason,productionPoints:e.productionPoints,positionFinish:e.positionFinish,basisSeason:e.basisSeason,basisRound:e.basisRound,keeperSeason:e.marketSeason,keeperRound:e.keeperCost,keeperYear:e.keeperYear,maxKeeperYears:e.maxKeeperYears,marketSeason:e.marketSeason,marketAdp:e.marketAdp,expectedRound:e.marketProjectedRound,roundValue:e.roundValue,standing:e.standing}}function ke(e){return Math.round(Number(e)*10)/10}function Ae(e){let{member:t=null,sleeperUserId:n=null,roster:r=null,players:i=null,draftPicks:a=[],rules:o=null,targetSeason:s=null,keeperRows:c=[],maxKeepers:l=null,market:u=B,production:d=V}=e||{};if(!t)return{state:`no-member`};if(!n)return{state:`no-sleeper-id`,member:t};if(!r)return{state:`no-roster`,member:t,sleeperUserId:n};let f=Array.isArray(r.players)?r.players.map(String):[];if(!f.length)return{state:`no-players`,member:t,sleeperUserId:n,roster:r};let p=Se(ve({playerIds:f,players:i||{},draftPicks:a,sleeperUserId:n,rules:o,targetSeason:s,keeperRows:c,memberId:t?.id,market:u,production:d})),m=A(s),h=ye(p,u);return{state:`ready`,member:t,sleeperUserId:n,roster:r,rules:o,targetSeason:s,maxKeepers:l,keeperRows:c,context:m,positions:w,data:h,market:{available:u.available,source:u.source,scoringFormat:u.scoringFormat,updatedAt:u.updatedAt,freshness:u.freshness},candidates:p,counts:{total:p.length,costKnown:p.filter(e=>e.standing===`eligible`).length,basisKnown:p.filter(e=>e.basisRound!=null).length,noPriorRound:p.filter(e=>e.basisRound==null&&e.class!==H.UNKNOWN).length,unavailable:p.filter(e=>e.standing===`unavailable`).length,needsReview:p.filter(e=>e.reviewNeeded&&e.class!==H.UNKNOWN).length,unknownPlayer:p.filter(e=>e.class===H.UNKNOWN).length,withProduction:p.filter(e=>e.productionPoints!=null).length,withMarket:p.filter(e=>e.marketProjectedRound!=null).length},shortlist:Math.min(p.length,Math.max(3,(Number(l)||0)+2))}}async function je({season:e,onSaved:n=()=>{}}={}){let r=document.createElement(`div`);r.className=`overlay ke-overlay`,r.innerHTML=`
    <div class="overlay-card wide ke-card" role="dialog" aria-modal="true"
         aria-labelledby="ke-title">
      <header class="ke-head">
        <div>
          <span class="eyebrow">Record a keeper</span>
          <h2 id="ke-title">${t(e??``)} keepers</h2>
          <p class="muted tiny" data-ke-rules></p>
        </div>
        <button type="button" class="btn ghost small" data-ke-close>Close</button>
      </header>
      <div class="ke-body" data-ke-body>
        <p class="muted tiny">Loading the league…</p>
      </div>
    </div>`,document.body.appendChild(r);let i=u(r.querySelector(`.ke-card`),{initial:()=>r.querySelector(`[data-ke-search]`)||r.querySelector(`[data-ke-member]`)||r.querySelector(`[data-ke-close]`)}),a=()=>{document.removeEventListener(`keydown`,s),window.removeEventListener(`hashchange`,a),i(),r.remove()},s=e=>{e.key===`Escape`&&a()};document.addEventListener(`keydown`,s),window.addEventListener(`hashchange`,a),r.addEventListener(`click`,e=>{e.target===r&&a()}),r.querySelector(`[data-ke-close]`).addEventListener(`click`,a);let c=r.querySelector(`[data-ke-body]`),l;try{l=await Ne(e)}catch(e){c.innerHTML=`<p class="muted">Could not load the league. ${t(e.message||``)}</p>`;return}let d=L(l.rules),f=N(l.rules,{targetSeason:l.season});r.querySelector(`[data-ke-rules]`).textContent=d?`${e} rules · ${d}${f?` — ${f.text}`:``}`:`No keeper rules are configured for this season`;let p={step:`member`,member:null,pick:null,search:``},h=()=>{p.step===`member`?c.innerHTML=Fe(l):p.step===`player`?c.innerHTML=Ie(l,p):c.innerHTML=ze(l,p),g()};function g(){c.querySelector(`[data-ke-back]`)?.addEventListener(`click`,()=>{p.step=p.step===`review`?`player`:`member`,p.step===`member`&&(p.pick=null),h()}),c.querySelectorAll(`[data-ke-member]`).forEach(e=>{e.addEventListener(`click`,async()=>{p.member=l.members.find(t=>String(t.id)===e.dataset.keMember)||null,p.search=``,p.step=`player`,h(),await Pe(l,p.member),p.step===`player`&&h()})});let e=c.querySelector(`[data-ke-search]`);e&&e.addEventListener(`input`,()=>{p.search=e.value;let t=c.querySelector(`[data-ke-list]`);t&&(t.innerHTML=Le(l,p)),_()}),_();let t=c.querySelector(`[data-ke-form] input[name=round]`);if(t){let e=c.querySelector(`[data-ke-override]`),n=p.pick?.standing?.calculatedRound??null;t.addEventListener(`input`,()=>{let r=Number(t.value),i=n!=null&&Number.isFinite(r)&&r!==n;e.textContent=i?`Override — the rules calculate R${n}. This will be saved as R${r}.`:n==null?`No calculated value — the round you enter is the record.`:`Calculated R${n}. Change it only to overrule the rules.`,e.classList.toggle(`is-override`,i)})}c.querySelector(`[data-ke-form]`)?.addEventListener(`submit`,async e=>{e.preventDefault(),await v(e.currentTarget)}),c.querySelector(`[data-ke-next]`)?.addEventListener(`click`,()=>{p.step=`member`,p.member=null,p.pick=null,h()})}function _(){c.querySelectorAll(`[data-ke-player]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=l.rosters.get(String(p.member.id));p.pick=t?.candidates.find(t=>t.playerId===e.dataset.kePlayer)||null,p.pick&&(p.step=`review`,h())})})}h();async function v(e){let t=e.querySelector(`button[type=submit]`);t.disabled=!0;let r=p.pick,i=Number(e.round.value),a=r.standing.calculatedRound,s=Number.isFinite(i)&&i!==a,u={year:l.season,member_id:p.member.id,player_id:r.playerId,team:p.member.team_name||p.member.display_name,player:r.name||`Player ${r.playerId}`,player_name:r.name||null,player_pos:r.position||null,player_team:r.nflTeam||null,team_snapshot:p.member.team_name||null,basis_round:r.standing.basisRound,basis_season:r.standing.basisSeason,keeper_year:r.standing.keeperYear,calculated_round:a,round_cost:Number.isFinite(i)?i:a,round_overridden:s,rules_season:l.rules?.effective_season??null,notes:e.notes.value.trim()};try{await o(`keepers`,u),m(s?`Saved ${u.player} at R${u.round_cost} (override)`:`Saved ${u.player} at R${u.round_cost}`),l.taken.set(`${l.season}:${r.playerId}`,!0),l.existing.push(u),l.rosters.delete(String(p.member.id)),p.step=`member`,p.member=null,p.pick=null,h(),n()}catch(e){t.disabled=!1,c.querySelector(`[data-ke-error]`).textContent=Me(e)}}}function Me(e){if(e?.code===`23505`)return`That player is already recorded as a keeper this season.`;let t=e?.message||`Could not save that keeper`;return/member_id|player_id|column/.test(t)?`Run keeper_rules_schema.sql then keeper_basis_correction.sql in Supabase to enable keeper entry.`:t}async function Ne(e){let[t,n,r]=await Promise.all([h(),c().from(`keeper_rules`).select(`effective_season, max_keeper_seasons, cost_basis, round_adjustment, progression`).order(`effective_season`,{ascending:!1}),c().from(`keepers`).select(`year, member_id, player_id, player_name, team, player, round_cost`)]),i=r.error?[]:r.data||[],a=new Map;for(let t of i)t.player_id!=null&&Number(t.year)===Number(e)&&a.set(`${e}:${t.player_id}`,!0);return{season:Number(e),members:t,rules:P(n.error?[]:n.data||[],e),existing:i,taken:a,rosters:new Map,players:null}}async function Pe(e,t){let n=String(t.id);if(e.rosters.has(n))return;if(!t.sleeper_user_id){e.rosters.set(n,{season:null,candidates:[],noLink:!0});return}let r=(await c().from(`sleeper_rosters`).select(`season, players, team_name`).eq(`sleeper_user_id`,t.sleeper_user_id).order(`season`,{ascending:!1}).limit(4)).data||[],i=r.find(e=>(e.players||[]).length)||r[0]||null,a=Array.isArray(i?.players)?i.players.map(String):[];if(!a.length){e.rosters.set(n,{season:i?.season??null,candidates:[],empty:!0});return}let[o,s]=await Promise.all([e.players?Promise.resolve(e.players):y().catch(()=>({})),c().from(`sleeper_draft_picks`).select(`season, player_id, round, pick_no, sleeper_user_id`).in(`player_id`,a)]);e.players=o;let l=s.error?[]:s.data||[],u=a.map(n=>{let r=o[n]||null,i=M(l,n,{targetSeason:e.season}),a=te(e.existing,{playerId:n,memberId:t.id,beforeSeason:e.season}),s=j({config:e.rules,targetSeason:e.season,basisRound:i.round,basisSeason:i.season,priorKeeperSeasons:a});return{playerId:n,name:r?.n||null,position:r?.p||``,nflTeam:r?.t||``,basis:i,standing:s,alreadyKept:e.taken.has(`${e.season}:${n}`)}}),d={QB:0,RB:1,WR:2,TE:3};u.sort((e,t)=>(d[e.position]??9)-(d[t.position]??9)||String(e.name||e.playerId).localeCompare(String(t.name||t.playerId))),e.rosters.set(n,{season:i?.season??null,candidates:u})}function Fe(e){return`
    <p class="ke-hint">Choose the member recording a keeper.</p>
    <div class="ke-members">
      ${e.members.map(n=>{let r=e.existing.filter(t=>Number(t.year)===e.season&&String(t.member_id)===String(n.id));return`
        <button type="button" class="ke-member" data-ke-member="${n.id}">
          <span class="ke-member-main">
            <strong>${t(n.display_name)}</strong>
            ${n.team_name?`<span class="muted tiny">${t(n.team_name)}</span>`:``}
          </span>
          <span class="ke-member-state">${r.length?`${r.length} recorded`:`<span class="muted">none yet</span>`}</span>
        </button>`}).join(``)}
    </div>`}function Ie(e,n){let r=e.rosters.get(String(n.member.id));return`
    <div class="ke-step-head">
      <button type="button" class="btn ghost small" data-ke-back>← Members</button>
      <div>
        <strong>${t(n.member.display_name)}</strong>
        ${r?.season?`<span class="muted tiny"> · ${t(r.season)} roster</span>`:``}
      </div>
    </div>
    ${r?``:`<p class="muted tiny">Reading the roster…</p>`}
    ${r?.noLink?`<p class="muted">${t(n.member.display_name)} is not linked to a
      Sleeper account, so there is no roster to choose from. An admin can link it
      on the Admin page.</p>`:``}
    ${r?.empty?`<p class="muted">No synced season has any players on this roster yet.
      Run <strong>Sync Sleeper</strong> on the Admin page.</p>`:``}
    ${r?.candidates?.length?`
      <label class="ke-search">
        <span class="sr-only">Search this roster</span>
        <input type="search" data-ke-search placeholder="Search ${t(n.member.display_name)}’s roster"
               value="${t(n.search)}" autocomplete="off">
      </label>
      <div class="ke-list" data-ke-list>${Le(e,n)}</div>`:``}`}function Le(e,n){let r=e.rosters.get(String(n.member.id)),i=n.search.trim().toLowerCase(),a=(r?.candidates||[]).filter(e=>!i||String(e.name||``).toLowerCase().includes(i)||String(e.position||``).toLowerCase()===i||String(e.nflTeam||``).toLowerCase()===i),o=[[`Available`,a.filter(e=>e.standing.state===`eligible`&&!e.alreadyKept)],[`Needs review`,a.filter(e=>e.standing.state===`review`&&!e.alreadyKept)],[`Unavailable`,a.filter(e=>e.alreadyKept||e.standing.state===`unavailable`||e.standing.state===`no-rules`)]];return a.length?o.filter(([,e])=>e.length).map(([n,r])=>`
    <div class="ke-group">
      <div class="ke-group-head">${t(n)}<span class="count">${r.length}</span></div>
      ${r.map(t=>Re(t,n===`Unavailable`,e.season)).join(``)}
    </div>`).join(``):`<p class="muted tiny">Nobody on this roster matches that search.</p>`}function Re(e,n,r){let i=e.name||`Player ${e.playerId}`,a=[e.position,e.nflTeam].filter(Boolean).join(` · `),o=e.alreadyKept?`Already recorded this season`:e.standing.state===`eligible`?`${e.standing.basisSeason} Draft R${e.standing.basisRound} · ${r} Keeper R${e.standing.calculatedRound} · ${e.standing.finalKeeperYear?`FINAL YEAR`:`Year ${e.standing.keeperYear} of ${e.standing.maxKeeperYears}`}`:e.standing.reason;return`
    <${n?`div`:`button type="button"`} class="ke-player ${n?`is-locked`:``}"
        ${n?``:`data-ke-player="${t(e.playerId)}"`}>
      <span class="ke-player-main">
        <span class="ke-player-name">${t(i)}</span>
        ${a?`<span class="ke-player-where">${t(a)}</span>`:``}
        <span class="ke-player-line">${t(o)}</span>
      </span>
      ${e.standing.calculatedRound!=null&&!e.alreadyKept?`<span class="ke-player-round">R${e.standing.calculatedRound}</span>`:``}
    </${n?`div`:`button`}>`}function ze(e,n){let r=n.pick,i=r.standing,a=r.name||`Player ${r.playerId}`,o=i.calculatedRound;return`
    <div class="ke-step-head">
      <button type="button" class="btn ghost small" data-ke-back>← ${t(n.member.display_name)}’s roster</button>
    </div>
    <form data-ke-form class="ke-review">
      <div class="ke-review-who">
        <strong>${t(a)}</strong>
        <span class="muted tiny">${t([r.position,r.nflTeam].filter(Boolean).join(` · `))}</span>
        <span class="muted tiny">${t(n.member.display_name)}${n.member.team_name?` · ${t(n.member.team_name)}`:``} · ${e.season}</span>
      </div>

      <dl class="ke-facts">
        <div><dt>${t(i.basisSeason??`Previous season`)} DFL draft</dt><dd>${i.basisRound==null?`<span class="muted">not found</span>`:`Round ${i.basisRound}`}</dd></div>
        <div><dt>Keeper year</dt><dd>${i.keeperYear==null?`<span class="muted">—</span>`:`${i.keeperYear} of ${i.maxKeeperYears}${i.finalKeeperYear?` · final`:``}`}</dd></div>
        <div><dt>${t(e.season)} keeper cost</dt><dd>${o==null?`<span class="muted">not calculable</span>`:`Round ${o}`}</dd></div>
      </dl>

      ${i.basisRound==null?`<p class="ke-warn">${t(i.reason)}. Enter the keeper
        round yourself to record this one.${r.basis.otherSeasons.length?` For reference only, this league drafted them in
              ${t(r.basis.otherSeasons.map(e=>`${e.season} R${e.round}`).join(`, `))} —
              none of which is the ${t(i.basisSeason??``)} basis.`:``}</p>`:``}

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
    </form>`}var{BG:Be,CARD:Ve,LINE:He,INK:Ue,MUTED:We,GOLD:Ge,ACCENT:Ke,BRAND_RED:qe,BRAND_YELLOW:Je}=D;function Ye({season:e,members:t=[],keeperRows:n=[],players:r={},rules:i=null}){let a=Number(e),o=(n||[]).filter(e=>Number(e.year??e.season)===a),s=new Map(t.map(e=>[String(e.id),[]])),c=new Map;for(let e of t)for(let t of[e.team_name,e.display_name,...e.team_name_aliases||[]])if(t){let n=String(t).trim().toLowerCase(),r=String(e.id);c.set(n,c.has(n)&&c.get(n)!==r?null:r)}let l=e=>{let n=String(e||``).trim().toLowerCase();if(n.length<3)return null;let r=t.filter(e=>[e.display_name,e.team_name,...e.team_name_aliases||[]].some(e=>String(e||``).trim().toLowerCase().startsWith(n)));return r.length===1?String(r[0].id):null},u=[];for(let e of o){let t=e.member_id==null?null:String(e.member_id);if(!t||!s.has(t)){let n=String(e.team||``).trim().toLowerCase();t=c.get(n)||l(n)}t&&s.has(t)?s.get(t).push(e):u.push(e)}let d=i?.max_keeper_seasons??null,f=e=>{let t=e.player_id==null?null:r[String(e.player_id)],i=e.player_pos||t?.p||``,o=e.player_team||t?.t||``;return{id:e.player_id==null?``:String(e.player_id),position:i,name:e.player_name||e.player||`—`,where:[i,o].filter(e=>e&&e!==`FA`).join(` · `),round:e.round_cost==null?null:Number(e.round_cost),legacy:e.player_id==null,overridden:e.round_overridden===!0,tenure:e.player_id==null?null:F(n,{playerId:e.player_id,memberId:e.member_id,season:a,max:d})}},p=t.map(e=>({member:e.display_name||``,team:e.team_name||``,keepers:(s.get(String(e.id))||[]).map(f)}));return{season:a,rows:p,also:u.map(f),submitted:p.filter(e=>e.keepers.length).length,total:p.length,rulesLine:L(i)}}function q(e){return e?[`DFL ${e.season} keepers — ${e.submitted} of ${e.total} submitted`,...e.rows.map(e=>{let t=e.team||e.member;return e.keepers.length?`${t}: ${e.keepers.map(e=>{let t=e.round==null?``:` (R${e.round})`,n=e.tenure?.max?` yr ${e.tenure.year}/${e.tenure.max}`:``;return`${e.name}${t}${n}`}).join(`, `)}`:`${t}: no keeper submitted`})].join(`
`):``}function Xe(e){return k(x(e))}function Ze(e){if(!e||!e.total)return S({title:`DFL HQ — Keepers`,text:q(e),url:location.href})===`copied`?`Copied to the clipboard`:`Sharing…`;try{let t=Xe(e);return O(t,`dfl-keepers-${e.season}.png`,{title:`DFL HQ — ${e.season} keepers`,text:q(e)})===`saved`?`Saved the keeper board to your downloads`:`Sharing…`}catch(t){return console.warn(`keeper board: falling back to text`,t),S({title:`DFL HQ — ${e.season} keepers`,text:q(e),url:location.href})===`copied`?`Copied to the clipboard`:`Sharing…`}}var J=null;async function Y(t){let[n,r]=await Promise.all([e(`keepers`,{order:`team`,asc:!0}),h().catch(()=>[])]),i=await c().from(`keeper_rules`).select(`effective_season, max_keeper_seasons, cost_basis, round_adjustment, progression`).then(e=>e.error?[]:e.data||[],()=>[]);if(!n.length){t.innerHTML=`
      <header class="page-head"><h1>Keepers</h1></header>
      <div data-advisor-host></div>
      <div id="keeper-body">
        ${f(`No keepers recorded yet.`)}
        ${l()?`<div class="row-end ke-actions">
           <button type="button" class="btn" data-keeper-entry>Add keeper</button>
           ${s(`keepers`,`Add by hand`)}
         </div>`:``}
      </div>`,d(t.querySelector(`#keeper-body`),()=>Y(t)),t.addEventListener(`click`,e=>{e.target.closest(`[data-keeper-entry]`)&&je({season:new Date().getFullYear(),onSaved:()=>Y(t)})}),X(t);return}let a=[...new Set(n.map(e=>e.year))].sort((e,t)=>t-e);a.includes(J)||(J=a[0]),t.innerHTML=`
    <header class="page-head">
      <h1>Keepers</h1>
      <p class="page-sub" id="keeper-count"></p>
    </header>

    <div data-advisor-host></div>

    <h2 class="section-title">League keepers</h2>
    <div class="tabs" id="year-tabs">
      ${a.map(e=>`<button data-year="${e}" class="${e===J?`on`:``}">${e}</button>`).join(``)}
    </div>
    <div id="keeper-body"></div>
  `;let o=t.querySelector(`#keeper-body`),u=t.querySelector(`#keeper-count`),g=()=>{let e=n.filter(e=>e.year===J),t=p(e,`team`).size;u.textContent=e.length?`${J} · ${e.length} keeper${e.length===1?``:`s`} across ${t} team${t===1?``:`s`}`:`${J} · nothing recorded`;let a=P(i,J)?.max_keeper_seasons??I.max_keeper_seasons;o.innerHTML=st(e,a,r)+`<div class="row-end ke-actions">
           <button type="button" class="btn ghost small" data-keeper-share>Share keeper board</button>
           ${l()?`<button type="button" class="btn" data-keeper-entry>Add keeper</button>
             ${s(`keepers`,`Add by hand`,{year:J})}`:``}
         </div>`};t.querySelector(`#year-tabs`).addEventListener(`click`,e=>{let n=e.target.closest(`button[data-year]`);n&&(J=Number(n.dataset.year),t.querySelectorAll(`#year-tabs button`).forEach(e=>e.classList.toggle(`on`,Number(e.dataset.year)===J)),g())}),d(o,()=>Y(t)),t.addEventListener(`click`,e=>{e.target.closest(`[data-keeper-entry]`)&&je({season:J,onSaved:()=>Y(t)})});let _=null;(async()=>{try{let e=await h(),t=n.filter(e=>e.player_id!=null).map(e=>String(e.player_id)),r=n.some(e=>e.player_id!=null&&!e.player_pos)&&t.length?await y().catch(()=>({})):{},i=await c().from(`keeper_rules`).select(`effective_season, max_keeper_seasons, cost_basis, round_adjustment, progression`);_={members:e,players:r,ruleSets:i.error?[]:i.data||[]}}catch{_={members:[],players:{},ruleSets:[]}}})(),t.addEventListener(`click`,e=>{if(!e.target.closest(`[data-keeper-share]`))return;if(!_){m(`Still reading the league — try again in a moment`);return}let t=Ye({season:J,members:_.members,keeperRows:n,players:_.players,rules:P(_.ruleSets,J)});m(Ze(t))}),g(),X(t)}async function X(e){let n=e.querySelector(`[data-advisor-host]`);if(!n)return;let r=i();if(!r){n.innerHTML=Z(Q({state:`no-member`}));return}if(!r.sleeper_user_id){n.innerHTML=Z(Q({state:`no-sleeper-id`,member:r}),r);return}n.innerHTML=Z(`<p class="muted tiny">Reading your roster, last season and the draft board…</p>`,r);let a;try{a=await $e(r)}catch(e){n.innerHTML=Z(`<p class="muted tiny">Could not read your roster. ${t(e.message||``)}</p>`,r);return}n.innerHTML=Z(Q(a),r),await Qe(n,a,r)}async function Qe(e,t,n){let r=t?.context?.targetSeason;if(!r||!e)return;let i=null;try{i=await re(r)}catch{return}if(!i)return;e.parentElement?.querySelectorAll(`[data-keeper-self-host]`).forEach(e=>e.remove());let a=document.createElement(`div`);a.dataset.keeperSelfHost=`1`,e.insertAdjacentElement(`afterend`,a);let o=async()=>{let e=[];try{e=await ie(r,i.member_id)}catch{e=[]}let n=ae(t.candidates||[]);return a.innerHTML=le({season:r,status:i,mine:e,options:n,keeperRows:t.keeperRows||[],maxKeeperSeasons:t.rules?.max_keeper_seasons??I.max_keeper_seasons}),n},s=await o();ue(a,{season:r,memberId:i.member_id,options:s,onSaved:async()=>{try{i=await re(r)||i}catch{}await o(),Y(document.getElementById(`view`)||document.body)}})}async function $e(e){let t=e.sleeper_user_id,[n,r,i,a]=await Promise.all([c().from(`sleeper_rosters`).select(`season, players, team_name, synced_at`).eq(`sleeper_user_id`,t).order(`season`,{ascending:!1}).limit(4),c().from(`sleeper_leagues`).select(`season, max_keepers, status, scoring_settings`).order(`season`,{ascending:!1}).limit(1),c().from(`keeper_rules`).select(`effective_season, max_keeper_seasons, cost_basis, round_adjustment, progression, updated_at`).order(`effective_season`,{ascending:!1}),c().from(`keepers`).select(`year, member_id, player_id, player_name, team, player, round_cost`)]),o=n.data||[],s=o.find(e=>(e.players||[]).length)||o[0]||null,l=(r.data||[])[0]||null,u=r.error?null:l?.max_keepers??null,d=r.error?null:l?.scoring_settings||null,f=l?.season??null,p=A(f),m=i.error?[]:i.data||[],h=P(m,f),g=a.error?[]:a.data||[],b=Array.isArray(s?.players)?s.players.map(String):[],x=((p.draftBasisSeason==null?{data:[]}:await c().from(`sleeper_rosters`).select(`roster_id`).eq(`season`,p.draftBasisSeason)).data||[]).length||null,S=T(d),[w,E,D,O]=await Promise.all([b.length?y().catch(()=>({})):Promise.resolve({}),b.length?c().from(`sleeper_draft_picks`).select(`season, player_id, round, pick_no, sleeper_user_id`).in(`player_id`,b):Promise.resolve({data:[]}),b.length&&d?v(p.productionSeason).catch(()=>({data:{},fetchedAt:0})):Promise.resolve({data:{},fetchedAt:0}),b.length?_(p.marketSeason,S).catch(()=>({data:[],fetchedAt:0})):Promise.resolve({data:[],fetchedAt:0})]),k=D.data||{},j=d?ee({stats:k,players:w,scoringSettings:d}):new Map,M=d?C({playerIds:b,stats:k,players:w,scoringSettings:d}):new Map,N=new Map;for(let e of b){let t=j.get(e),n=M.get(e);t?N.set(e,{...t,games:n?.games??null}):n?.points!=null&&N.set(e,{...n,positionRank:null,label:null})}let F=me(O.data||[],{leagueSize:x,scoringFormat:S,season:p.marketSeason}),I=F.length?z(F):B;return{...Ae({member:e,sleeperUserId:t,roster:s,players:w,draftPicks:E.error?[]:E.data||[],rules:h,targetSeason:f,keeperRows:g,maxKeepers:u,market:I,production:N.size?N:V}),needsDraftSync:!!E.error,needsRulesMigration:!!i.error,needsScoring:!d,leagueSize:x,scoringFormat:S,leagueSeason:l?.season??null,rosterSeason:s?.season??null}}function Z(e,n){return`
    <section class="card keeper-advisor" data-collapse="keeper-advisor"
             data-collapse-title="Keeper advisor"${n?` data-collapse-badge="${t(n.display_name)}"`:``}>
      ${e}
    </section>`}function Q(e){if(e.state===`no-member`)return`<p class="muted">Pick your name in the top right and this will show your
      own keeper options.</p>`;if(e.state===`no-sleeper-id`)return`<p class="muted">${t(e.member.display_name)} is not linked to a Sleeper
      account yet, so there is no roster to read. An admin can link it on the
      Admin page.</p>`;if(e.state===`no-roster`)return`<p class="muted">No roster has been synced for you yet. An admin can run
      <strong>Sync Sleeper</strong> on the Admin page.</p>`;if(e.state===`no-players`)return`<p class="muted">No synced season has any players on your roster yet. An
      admin can run <strong>Sync Sleeper</strong> on the Admin page.</p>`;let{candidates:n,counts:r,rules:i,context:a,shortlist:o,market:s}=e,c=n[0]?.standing===`eligible`?n[0]:null,l=+!!c,u=n.slice(l,o),d=n.slice(o);return`
    ${et(c,n,e)}

    ${nt(i,a)}
    ${rt(s)}

    <ol class="ka-list" start="${l+1}" ${u.length?``:`hidden`}>
      ${u.map((e,t)=>at(e,l+t+1,n)).join(``)}
    </ol>

    ${d.length?`
      <div class="ka-more" data-collapse="keeper-compare" data-collapse-default="folded"
           data-collapse-title="Compare all ${r.total}"
           data-collapse-badge="${d.length} more">
        ${ot(n,a)}
      </div>`:``}

    ${it(e).map(e=>`<p class="ka-blocker">${e}</p>`).join(``)}`}function et(e,n,r){if(!e)return``;let i=Ce(e,n),a=i.find(e=>tt.has(e))||null,o=i.filter(e=>e!==a),s=Ee(e);return`
    <div class="ka-lead-card">
      ${a?`<span class="ka-headline">${t(a)}</span>`:``}
      <p class="ka-lead-who"><strong>${t(e.name||`Player ${e.playerId}`)}</strong>
        <span class="ka-where">${t([e.position,e.nflTeam].filter(Boolean).join(` · `))}</span></p>
      <dl class="ka-facts">
        ${s.map(e=>`<div><dt>${t(e.label)}</dt><dd>${t(e.value)}</dd></div>`).join(``)}
      </dl>
      <p class="ka-why-long">${t(De(e))}</p>
      ${o.length?`<span class="ka-badges">${o.map(e=>`<span class="pill tiny ${$.has(e)?`is-call`:``}">${t(e)}</span>`).join(``)}</span>`:``}
    </div>`}var tt=new Set([K.BEST_VALUE,K.BEST_PLAYER,K.SAFE_CHOICE,K.FINAL_YEAR,K.VALUE_PLAY]),$=new Set([...tt,K.POOR_VALUE]);function nt(e,n){let r=L(e);return r?`<p class="ka-rules">${t(n.targetSeason??``)} keeper rules ·
    ${t(r)}</p>`:``}function rt(e){if(!e?.available)return``;let n=e.freshness;return`<p class="ka-source ${n?.stale?`is-stale`:``}">${t(e.source||`Market`)}
    ${e.scoringFormat?`· ${t(e.scoringFormat.replace(`_`,` `))}`:``}
    ${n?.label?`· ${t(n.label)}`:``}</p>`}function it(e){let{context:n,rules:r}=e,i=[];return e.needsRulesMigration?i.push(`Keeper rules are not switched on yet. Run
      <strong>keeper_rules_schema.sql</strong> in the Supabase SQL editor.`):r||i.push(`No keeper rules are configured for ${t(n.targetSeason??`this season`)},
      so no keeper cost is shown.`),e.needsDraftSync&&i.push(`Draft rounds are missing. Run <strong>sleeper_draft_schema.sql</strong>,
      then <strong>Sync Sleeper</strong>.`),e.needsScoring&&i.push(`This league's scoring settings have not been synced, so
      ${t(n.productionSeason)} points cannot be worked out. Run
      <strong>Sync Sleeper</strong> on the Admin page.`),i}function at(e,n,r){let i=Ce(e,r),a=e.name||`Player ${e.playerId}`,o=[e.position,e.nflTeam].filter(Boolean).join(` · `),s=e.keeperCost==null?`<span class="ka-cost none" title="${e.standing===`unavailable`?`Not eligible under the configured rules`:`No ${e.basisSeason??`previous season`} draft round on record`}">—</span>`:`<span class="ka-cost">R${e.keeperCost}</span>`;return`
    <li class="ka-row ${e.class===H.UNKNOWN?`is-unknown`:``} ${e.standing===`unavailable`?`is-unavailable`:``}">
      <span class="ka-n" aria-hidden="true">${n}</span>
      <span class="ka-main">
        <span class="ka-name">${t(a)}</span>
        ${o?`<span class="ka-where">${t(o)}</span>`:``}
        <span class="ka-why">${Ee(e).map(e=>`<span class="ka-fact"><b>${t(e.label)}</b> ${t(e.value)}</span>`).join(``)}</span>
        ${i.length?`<span class="ka-badges">${i.map(e=>`<span class="pill tiny ${$.has(e)?`is-call`:``}">${t(e)}</span>`).join(``)}</span>`:``}
      </span>
      ${s}
    </li>`}function ot(e,n){let r=e.map(Oe),i=(e,t=0)=>e==null?`—`:Number(e).toFixed(t);return`
    <div class="ka-table-wrap">
      <table class="ka-table">
        <thead>
          <tr>
            <th>Player</th><th>Pos</th>
            <th class="num">${t(n.productionSeason)} Pts</th>
            <th>${t(n.productionSeason)} Finish</th>
            <th class="num">${t(n.draftBasisSeason)} Draft</th>
            <th class="num">${t(n.targetSeason)} Keeper</th>
            <th class="num">${t(n.marketSeason)} ADP</th>
            <th class="num">${t(n.marketSeason)} Exp.</th>
            <th class="num">Value</th>
            <th>Keeper year</th>
          </tr>
        </thead>
        <tbody>
          ${r.map(e=>`
            <tr class="${e.standing===`unavailable`?`is-unavailable`:``}">
              <td>${t(e.player)}</td>
              <td>${t(e.position)}</td>
              <td class="num">${i(e.productionPoints,1)}</td>
              <td>${t(e.positionFinish||`—`)}</td>
              <td class="num">${e.basisRound==null?`—`:`R${e.basisRound}`}</td>
              <td class="num">${e.keeperRound==null?`—`:`R${e.keeperRound}`}</td>
              <td class="num">${i(e.marketAdp,1)}</td>
              <td class="num">${e.expectedRound==null?`—`:`R${e.expectedRound}`}</td>
              <td class="num ${e.roundValue!=null&&e.roundValue>0?`is-plus`:``}">${e.roundValue==null?`—`:e.roundValue>0?`+${e.roundValue}`:e.roundValue}</td>
              <td>${e.keeperYear!=null&&e.maxKeeperYears!=null?`${e.keeperYear} of ${e.maxKeeperYears}`:`—`}</td>
            </tr>`).join(``)}
        </tbody>
      </table>
    </div>`}function st(e,i,o){let s=a(`keepers`,e);return s.length?`
    <div class="card keepcard">
      <div class="kp-head" aria-hidden="true">
        <span>Team</span><span>Keeper</span><span>Held</span><span class="kp-r">Round</span>
      </div>
      ${[...p(s,`team`).entries()].sort((e,t)=>e[0].localeCompare(t[0])).map(([e,a])=>a.map((a,s)=>`
        <div class="kp-row ${s===0?`kp-new`:``} ${r(`keepers`,a)}">
          <span class="kp-team">${s===0?t(b(e,o,{member_id:a.member_id})):``}</span>
          <span class="kp-player">
            ${t(a.player)}
            ${a.notes?`<span class="kp-note">${t(a.notes)}</span>`:``}
          </span>
          ${ct(a,i)}
          <span class="kp-cost ${a.round_cost==null?`none`:``}">${a.round_cost==null?`—`:`${t(a.round_cost)}`}</span>
          ${n(`keepers`,a,{compact:!0})}
        </div>`).join(``)).join(``)}
    </div>`:f(`No keepers for this year.`)}function ct(e,n){let r=Number(e.keeper_year),i=Number(e.year);if(!Number.isFinite(r)||r<1)return`<span class="kp-held none">—</span>`;let a=Number.isFinite(i)?i-r+1:null,o=Math.max(0,(n??I.max_keeper_seasons)-r);return`
    <span class="kp-held">
      ${a==null?``:`<span class="kp-since">${t(a)}</span>`}
      <span class="kp-left ${o===0?`is-final`:``}">${o===0?`final`:`${o} left`}</span>
    </span>`}export{Y as render};