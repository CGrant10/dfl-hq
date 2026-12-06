import{Br as e,Kr as t,On as n,Rr as r,Vr as i,gr as a,mr as o,zr as s}from"../app-core-DgQiNYPQ.js";var c=null;async function l(e){let[t,i,l,d,f]=await Promise.all([n().from(`finance_seasons`).select(`*`).order(`season`,{ascending:!1}),n().from(`finance_payments`).select(`*`).order(`owner_name`,{ascending:!0}),n().from(`finance_payouts`).select(`*`).order(`sort_order`,{ascending:!0}),n().from(`finance_expenses`).select(`*`).order(`expense_date`,{ascending:!0}),n().from(`finance_competitions`).select(`*`).order(`name`,{ascending:!0})]),p=t.error||i.error||l.error||d.error||f.error;if(p){e.innerHTML=`<header class="utility-head"><small>LEAGUE LEDGER</small><h1>League Fees</h1></header>`+s(p);return}let m={seasons:t.data||[],payments:i.data||[],payouts:l.data||[],expenses:d.data||[],comps:f.data||[]},h=[...new Set([...m.seasons.map(e=>e.season),...m.payments.map(e=>e.season),...m.payouts.map(e=>e.season),...m.expenses.map(e=>e.season),...m.comps.map(e=>e.season)])].sort((e,t)=>t-e);if(!h.length){e.innerHTML=`<header class="utility-head"><small>LEAGUE LEDGER</small><h1>League Fees</h1></header>${r(`No fees on record yet.`)}`;return}let g=Number(new URLSearchParams(location.hash.split(`?`)[1]||``).get(`season`));c=h.includes(g)?g:Number(o(`finance-season`,h.map(String),String(c||``)))||c,h.includes(c)||(c=h[0]),e.innerHTML=`
    <header class="utility-head"><small>LEAGUE LEDGER</small><h1>League Fees</h1></header>
    <div class="tabs" id="fin-years">
      ${h.map(e=>`<button data-year="${e}" class="${e===c?`on`:``}">${e}</button>`).join(``)}
    </div>
    <div id="fin-body"></div>
  `;let _=e.querySelector(`#fin-body`),v=()=>{_.innerHTML=u(m,c)};e.querySelector(`#fin-years`).addEventListener(`click`,t=>{let n=t.target.closest(`button[data-year]`);n&&(c=Number(n.dataset.year),a(`finance-season`,String(c)),e.querySelectorAll(`#fin-years button`).forEach(e=>e.classList.toggle(`on`,Number(e.dataset.year)===c)),v())}),v()}function u(t,n){let r=t.seasons.find(e=>e.season===n),i=t.payments.filter(e=>e.season===n),a=t.payouts.filter(e=>e.season===n),o=t.expenses.filter(e=>e.season===n),s=t.comps.filter(e=>e.season===n),c=Number(r?.buy_in||0),l=i.length,u=c*l,h=x(i,`amount_due`),g=x(i,`amount_paid`),b=h-g,S=x(o,`amount`),C=x(a,`amount`),w=g-S-C;return`
    ${f(c,l,u)}
    ${p({expected:h,collected:g,owed:b,spent:S,paidOut:C,remaining:w})}
    ${m(i)}
    ${_(a,u)}
    ${v(s)}
    ${y(o)}
    ${r?.notes?d(`Notes`,`<div class="card">
                    <div class="card-body">${e(r.notes)}</div></div>`):``}
  `}function d(t,n,r=``){return`<section class="fin-section">
    <h2 class="section-title">${e(t)}${r?`<span class="count">${e(r)}</span>`:``}</h2>
    ${n}
  </section>`}function f(e,n,r){return d(`League buy-in`,`
    <div class="card fin-summary-card">
      <div class="statgrid">
        ${b(`Buy-in`,t(e))}
        ${b(`Teams`,n)}
        ${b(`Prize pool`,t(r))}
      </div>
    </div>`)}function p(e){let n=e.remaining<0;return d(`Fees summary`,`
    <div class="card fin-summary-card">
      <div class="statgrid">
        
        ${b(`Expected`,t(e.expected))}
        ${b(`Collected`,t(e.collected))}
        ${b(`Owed`,t(e.owed),e.owed>0?`warn`:``)}
        ${b(`Expenses`,t(e.spent))}
        ${b(`Payouts`,t(e.paidOut))}
        ${b(`Balance`,t(e.remaining),n?`bad`:`good`)}
      </div>
      
      ${n?`<div class="card-meta">
        <strong class="warntext">More has been committed than collected.</strong>
      </div>`:``}
    </div>`)}function m(e){if(!e.length)return d(`Dues`,`<div class="card">${r(`Nobody added yet.`)}</div>`);let t=e.filter(e=>g(e).key===`paid`).length;return d(`Dues`,`
    <div class="card duecard">
      ${e.map(h).join(``)}
    </div>`,`${t}/${e.length} paid`)}function h(n){let r=g(n),i=Number(n.amount_due||0),a=Number(n.amount_paid||0),o=i-a,s=r.key===`paid`?t(a):r.key===`partial`?`${t(a)} of ${t(i)}`:`${t(i)} due`;return`
    <div class="due-row">
      <span class="due-dot ${r.cls}" title="${r.label}" aria-hidden="true"></span>
      <span class="due-who" title="${e(n.owner_name)}">
        ${e(n.owner_name)}
        <span class="sr-only"> — ${r.label}</span>
      </span>
      <span class="due-figure ${o>0?`owing`:``}">${s}</span>
    </div>`}function g(e){let t=Number(e.amount_due||0),n=Number(e.amount_paid||0);return n>=t&&t>0?{key:`paid`,label:`Paid`,cls:`green`}:n>0?{key:`partial`,label:`Partial`,cls:`warn`}:{key:`unpaid`,label:`Unpaid`,cls:`red`}}function _(n,i){if(!n.length)return d(`Prize structure`,`<div class="card">${r(`No payouts set.`)}</div>`);let a=x(n,`amount`),o=i-a;return d(`Prize structure`,`
    <div class="card">
      <div class="tblwrap">
        <table class="tbl">
          <thead><tr><th>Payout</th><th>Winner</th><th class="num">Amount</th></tr></thead>
          <tbody>
            ${n.map(n=>`
              <tr>
                <td>
                  ${e(n.title)}
                  ${n.description?`<div class="muted tiny">${e(n.description)}</div>`:``}
                </td>
                <td class="muted">${e(n.winner||`—`)}</td>
                <td class="num">${t(n.amount)}</td>
              </tr>`).join(``)}
            <tr>
              <td colspan="2"><strong>Total payouts</strong></td>
              <td class="num"><strong>${t(a)}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
      
      ${i>0&&o!==0?`<div class="card-meta">
        ${o>0?`${t(o)} unallocated`:`<span class="warntext">${t(-o)} over the prize pool</span>`}
      </div>`:``}
    </div>`)}function v(n){return n.length?d(`Side competitions`,`
    <div class="card">
      ${n.map(n=>{let r=n.prize_pool==null?Number(n.buy_in||0)*Number(n.participants||0):Number(n.prize_pool);return`
          <div class="subcard">
            <div class="row" style="justify-content:space-between;align-items:baseline">
              <strong>${e(n.name)}</strong>
              <span class="pill ${n.status===`Finished`?`grey`:`green`}">${e(n.status)}</span>
            </div>
            <div class="statgrid" style="margin:8px 0 4px">
              ${b(`Buy-in`,t(n.buy_in))}
              ${b(`Players`,n.participants)}
              ${b(`Pool`,t(r))}
            </div>
            ${n.winner?`<div class="card-meta">Winner: <strong>${e(n.winner)}</strong></div>`:``}
            ${n.notes?`<div class="muted tiny">${e(n.notes)}</div>`:``}
          </div>`}).join(``)}
    </div>`):d(`Side competitions`,`<div class="card">${r(`None this season.`)}</div>`)}function y(n){return n.length?d(`Expenses`,`
    <div class="card">
      <div class="tblwrap">
        <table class="tbl">
          <thead><tr><th>Item</th><th>Date</th><th class="num">Amount</th></tr></thead>
          <tbody>
            ${n.map(n=>`
              <tr>
                <td>
                  ${e(n.description)}
                  ${n.notes?`<div class="muted tiny">${e(n.notes)}</div>`:``}
                </td>
                <td class="muted">${n.expense_date?e(i(n.expense_date)):`—`}</td>
                <td class="num">${t(n.amount)}</td>
              </tr>`).join(``)}
            <tr>
              <td colspan="2"><strong>Total</strong></td>
              <td class="num"><strong>${t(x(n,`amount`))}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>`):d(`Expenses`,`<div class="card">${r(`Nothing spent yet.`)}</div>`)}function b(t,n,r=``){return`<div class="stat"><span class="stat-v ${r}">${e(n)}</span><span class="stat-l">${e(t)}</span></div>`}function x(e,t){return e.reduce((e,n)=>e+Number(n[t]||0),0)}export{l as render};