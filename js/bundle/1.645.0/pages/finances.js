import{Br as e,Hr as t,Vr as n,_r as r,hr as i,kn as a,qr as o,zr as s}from"../app-core-BxM46eGj.js";var c=null;async function l(t){let[n,o,l,d,f]=await Promise.all([a().from(`finance_seasons`).select(`*`).order(`season`,{ascending:!1}),a().from(`finance_payments`).select(`*`).order(`owner_name`,{ascending:!0}),a().from(`finance_payouts`).select(`*`).order(`sort_order`,{ascending:!0}),a().from(`finance_expenses`).select(`*`).order(`expense_date`,{ascending:!0}),a().from(`finance_competitions`).select(`*`).order(`name`,{ascending:!0})]),p=n.error||o.error||l.error||d.error||f.error;if(p){t.innerHTML=`<header class="utility-head"><small>LEAGUE LEDGER</small><h1>League Fees</h1></header>`+e(p);return}let m={seasons:n.data||[],payments:o.data||[],payouts:l.data||[],expenses:d.data||[],comps:f.data||[]},h=[...new Set([...m.seasons.map(e=>e.season),...m.payments.map(e=>e.season),...m.payouts.map(e=>e.season),...m.expenses.map(e=>e.season),...m.comps.map(e=>e.season)])].sort((e,t)=>t-e);if(!h.length){t.innerHTML=`<header class="utility-head"><small>LEAGUE LEDGER</small><h1>League Fees</h1></header>${s(`No fees on record yet.`)}`;return}let g=Number(new URLSearchParams(location.hash.split(`?`)[1]||``).get(`season`));c=h.includes(g)?g:Number(i(`finance-season`,h.map(String),String(c||``)))||c,h.includes(c)||(c=h[0]),t.innerHTML=`
    <header class="utility-head"><small>LEAGUE LEDGER</small><h1>League Fees</h1></header>
    <div class="tabs" id="fin-years">
      ${h.map(e=>`<button data-year="${e}" class="${e===c?`on`:``}">${e}</button>`).join(``)}
    </div>
    <div id="fin-body"></div>
  `;let _=t.querySelector(`#fin-body`),v=()=>{_.innerHTML=u(m,c)};t.querySelector(`#fin-years`).addEventListener(`click`,e=>{let n=e.target.closest(`button[data-year]`);n&&(c=Number(n.dataset.year),r(`finance-season`,String(c)),t.querySelectorAll(`#fin-years button`).forEach(e=>e.classList.toggle(`on`,Number(e.dataset.year)===c)),v())}),v()}function u(e,t){let r=e.seasons.find(e=>e.season===t),i=e.payments.filter(e=>e.season===t),a=e.payouts.filter(e=>e.season===t),o=e.expenses.filter(e=>e.season===t),s=e.comps.filter(e=>e.season===t),c=Number(r?.buy_in||0),l=i.length,u=c*l,h=x(i,`amount_due`),g=x(i,`amount_paid`),b=h-g,S=x(o,`amount`),C=x(a,`amount`),w=g-S-C;return`
    ${f(c,l,u)}
    ${p({expected:h,collected:g,owed:b,spent:S,paidOut:C,remaining:w})}
    ${m(i)}
    ${_(a,u)}
    ${v(s)}
    ${y(o)}
    ${r?.notes?d(`Notes`,`<div class="card">
                    <div class="card-body">${n(r.notes)}</div></div>`):``}
  `}function d(e,t,r=``){return`<section class="fin-section">
    <h2 class="section-title">${n(e)}${r?`<span class="count">${n(r)}</span>`:``}</h2>
    ${t}
  </section>`}function f(e,t,n){return d(`League buy-in`,`
    <div class="card fin-summary-card">
      <div class="statgrid">
        ${b(`Buy-in`,o(e))}
        ${b(`Teams`,t)}
        ${b(`Prize pool`,o(n))}
      </div>
    </div>`)}function p(e){let t=e.remaining<0;return d(`Fees summary`,`
    <div class="card fin-summary-card">
      <div class="statgrid">
        
        ${b(`Expected`,o(e.expected))}
        ${b(`Collected`,o(e.collected))}
        ${b(`Owed`,o(e.owed),e.owed>0?`warn`:``)}
        ${b(`Expenses`,o(e.spent))}
        ${b(`Payouts`,o(e.paidOut))}
        ${b(`Balance`,o(e.remaining),t?`bad`:`good`)}
      </div>
      
      ${t?`<div class="card-meta">
        <strong class="warntext">More has been committed than collected.</strong>
      </div>`:``}
    </div>`)}function m(e){if(!e.length)return d(`Dues`,`<div class="card">${s(`Nobody added yet.`)}</div>`);let t=e.filter(e=>g(e).key===`paid`).length;return d(`Dues`,`
    <div class="card duecard">
      ${e.map(h).join(``)}
    </div>`,`${t}/${e.length} paid`)}function h(e){let t=g(e),r=Number(e.amount_due||0),i=Number(e.amount_paid||0),a=r-i,s=t.key===`paid`?o(i):t.key===`partial`?`${o(i)} of ${o(r)}`:`${o(r)} due`;return`
    <div class="due-row">
      <span class="due-dot ${t.cls}" title="${t.label}" aria-hidden="true"></span>
      <span class="due-who" title="${n(e.owner_name)}">
        ${n(e.owner_name)}
        <span class="sr-only"> — ${t.label}</span>
      </span>
      <span class="due-figure ${a>0?`owing`:``}">${s}</span>
    </div>`}function g(e){let t=Number(e.amount_due||0),n=Number(e.amount_paid||0);return n>=t&&t>0?{key:`paid`,label:`Paid`,cls:`green`}:n>0?{key:`partial`,label:`Partial`,cls:`warn`}:{key:`unpaid`,label:`Unpaid`,cls:`red`}}function _(e,t){if(!e.length)return d(`Prize structure`,`<div class="card">${s(`No payouts set.`)}</div>`);let r=x(e,`amount`),i=t-r;return d(`Prize structure`,`
    <div class="card">
      <div class="tblwrap">
        <table class="tbl">
          <thead><tr><th>Payout</th><th>Winner</th><th class="num">Amount</th></tr></thead>
          <tbody>
            ${e.map(e=>`
              <tr>
                <td>
                  ${n(e.title)}
                  ${e.description?`<div class="muted tiny">${n(e.description)}</div>`:``}
                </td>
                <td class="muted">${n(e.winner||`—`)}</td>
                <td class="num">${o(e.amount)}</td>
              </tr>`).join(``)}
            <tr>
              <td colspan="2"><strong>Total payouts</strong></td>
              <td class="num"><strong>${o(r)}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
      
      ${t>0&&i!==0?`<div class="card-meta">
        ${i>0?`${o(i)} unallocated`:`<span class="warntext">${o(-i)} over the prize pool</span>`}
      </div>`:``}
    </div>`)}function v(e){return e.length?d(`Side competitions`,`
    <div class="card">
      ${e.map(e=>{let t=e.prize_pool==null?Number(e.buy_in||0)*Number(e.participants||0):Number(e.prize_pool);return`
          <div class="subcard">
            <div class="row" style="justify-content:space-between;align-items:baseline">
              <strong>${n(e.name)}</strong>
              <span class="pill ${e.status===`Finished`?`grey`:`green`}">${n(e.status)}</span>
            </div>
            <div class="statgrid" style="margin:8px 0 4px">
              ${b(`Buy-in`,o(e.buy_in))}
              ${b(`Players`,e.participants)}
              ${b(`Pool`,o(t))}
            </div>
            ${e.winner?`<div class="card-meta">Winner: <strong>${n(e.winner)}</strong></div>`:``}
            ${e.notes?`<div class="muted tiny">${n(e.notes)}</div>`:``}
          </div>`}).join(``)}
    </div>`):d(`Side competitions`,`<div class="card">${s(`None this season.`)}</div>`)}function y(e){return e.length?d(`Expenses`,`
    <div class="card">
      <div class="tblwrap">
        <table class="tbl">
          <thead><tr><th>Item</th><th>Date</th><th class="num">Amount</th></tr></thead>
          <tbody>
            ${e.map(e=>`
              <tr>
                <td>
                  ${n(e.description)}
                  ${e.notes?`<div class="muted tiny">${n(e.notes)}</div>`:``}
                </td>
                <td class="muted">${e.expense_date?n(t(e.expense_date)):`—`}</td>
                <td class="num">${o(e.amount)}</td>
              </tr>`).join(``)}
            <tr>
              <td colspan="2"><strong>Total</strong></td>
              <td class="num"><strong>${o(x(e,`amount`))}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>`):d(`Expenses`,`<div class="card">${s(`Nothing spent yet.`)}</div>`)}function b(e,t,r=``){return`<div class="stat"><span class="stat-v ${r}">${n(t)}</span><span class="stat-l">${n(e)}</span></div>`}function x(e,t){return e.reduce((e,n)=>e+Number(n[t]||0),0)}export{l as render};