import {mountTradeRoutingBoard} from './trade-routing-board.js';
import {tradeEditSnapshot,restoreTradeEdit,replaceTradePlayer} from './trade-editor.js';
import {openTradeReplacement} from './trade-player-picker.js';
import {animateUi} from './ui-motion.js';
import {tradeDecisionMarkup} from './trade-decision-ui.js';
import {loadTradeWeekSchedules,tradeWeeklyOutlook} from './trade-weekly-outlook.js';
import {analyzerPlayerSignal} from "./analyzer-player-form.js";
// =====================================================================
// trade-desk.js - build a trade by hand and see who wins
// ---------------------------------------------------------------------
// The Trade Lab proposes deals. This is the other half: you already have
// a trade in mind, or somebody has offered you one, and the only question
// is whether to take it.
//
// It does not invent a second opinion. evaluateTrade() in team-analyzer.js
// is the same function the Lab's suggestions are scored with, and it runs
// on the league's own scoring settings - full PPR here, read from the
// synced Sleeper league rather than assumed. A trade judged here and the
// same trade suggested there cannot disagree.
//
// TWO ANSWERS, NOT ONE, because they are different questions and a single
// verdict hides the interesting case:
//
//   VALUE  - who gave up more, in asset terms. This is the "fair or not"
//            question, and it is the one that matters for a rebuild.
//   LINEUP - what it does to each side's weekly points RIGHT NOW. A
//            perfectly fair trade by value can still improve one starting
//            lineup and not the other, because value counts depth a
//            starting eleven cannot use.
//
// Rendering and event handling live here rather than in analyzer.js so a
// checkbox does not force the whole report to redraw - see update(), which
// repaints the verdict alone.
// =====================================================================

import {evaluateTradeDeal,applyTradeDeal} from './trade-workspace.js';
import {planTradeCounteroffers} from './trade-counter-plan.js';
import {tradeAdjustedImpacts,worthwhileTradeCoverage} from './trade-roster-context.js';
import {openTradeOfferImport} from './trade-offer-import-ui.js';
import {reconcileTradeDestinations,tradePerspective,tradeRoutingIssue} from './trade-routing.js';
import {lineupComparisonMarkup,counterofferMarkup} from './trade-workspace-ui.js';
import {playerPortrait} from './player-presentation.js';
import {createTradeConnection} from './trade-connected-motion.js';
import { esc } from "./ui.js";
import {tradeConfidence,confidenceMarkup} from './trade-confidence.js';
import {expertSourceMarkup} from './expert-rankings-model.js';

const num = value => (Number.isFinite(Number(value)) ? Number(value) : 0);
const signed = value => `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(num(value)).toFixed(1)}`;
const teamName = team => team?.team_name || team?.ownerName || `Team ${team?.roster_id || ""}`;
export const MAX_TRADE_PLAYERS = 8;

export function tradePlayerCount(sends = []) {
  return sends.reduce((total, selected) => total + (selected?.size ?? selected?.length ?? 0), 0);
}

/* Fairness is a percentage of the larger package, so the bands are about
   how lopsided a deal is rather than how big it is. */
export {verdictFor} from "./trade-verdict.js";
import {verdictFor} from "./trade-verdict.js";

/* The recommendation is from team A's point of view. Value carries a little
   more weight than one projected week, while a material lineup swing can
   still move a close deal. The thresholds deliberately leave a negotiation
   band instead of pretending every small model difference is decisive. */
export function recommendationFor(result) {
  if (!result) return null;
  if (result.projectionEvidence?.missing?.length) return { action: 'REVIEW', tone: 'negotiate', signal: 0, valueEdge: 0 };
  const confidence=tradeConfidence(result);
  if(confidence?.needsReview)return {action:'REVIEW',tone:'negotiate',signal:0,valueEdge:0};
  const valueGap = num(result.valueToA) - num(result.valueToB) - num(result.rosterCostA);
  const valueBase = Math.max(num(result.valueToA), num(result.valueToB), 1);
  const valueEdge = valueGap / valueBase * 100;
  /* FLEECE describes the VALUE of the exchange, not every reason to reject a
     trade. A strong incoming value package can still hurt this week's best
     lineup; calling that a fleece makes the analyzer contradict its own
     winner and totals. Derive fairness when a small unit fixture omits it so
     the same rule holds in tests, generated offers and the hand-built desk. */
  const suppliedFairness = Number(result.fairness);
  const fairness = Number.isFinite(suppliedFairness)
    ? suppliedFairness
    : Math.min(num(result.valueToA), num(result.valueToB)) / valueBase * 100;
  const rosterImpact = tradeAdjustedImpacts(result)[0];
  const signal = valueEdge * .55 + rosterImpact * 8;
  if(result.projectionEvidence?.stale?.length || result.projectionEvidence?.fallback?.length || result.projectionEvidence?.injuries?.length)
    return {action:'REVIEW',tone:'negotiate',signal,valueEdge};
  if(confidence&&confidence.level!=='strong')return {action:'NEGOTIATE',tone:'negotiate',signal,valueEdge};
  if (valueGap < 0 && fairness < 55) return { action: "FLEECE", tone: "pass", signal, valueEdge };
  // A helpful lineup must not erase a meaningful overpayment.
  if(valueEdge < -20) return {action:'PASS',tone:'pass',signal,valueEdge};
  if(valueEdge < -12 || result.comparableStarPremium) return {action:'NEGOTIATE',tone:'negotiate',signal,valueEdge};
  const incoming=result.incomingEvidence,outgoing=result.outgoingEvidence;
  if(incoming&&outgoing&&incoming.low<=outgoing.high&&outgoing.low<=incoming.high&&Math.abs(valueEdge)<12)
    return {action:'NEGOTIATE',tone:'negotiate',signal,valueEdge};
  if (signal <= -7) return { action: "PASS", tone: "pass", signal, valueEdge };
  if(!worthwhileTradeCoverage(result,{firstOnly:true})||result.rosterSafeguards?.[0]?.penalty>0&&rosterImpact<-.75)return {action:'NEGOTIATE',tone:'negotiate',signal,valueEdge};
  if (signal >= 7) return { action: "ACCEPT", tone: "accept", signal, valueEdge };
  return { action: "NEGOTIATE", tone: "negotiate", signal, valueEdge };
}

/** Keep the large recommendation stamp explicit when value and lineup point
 * in opposite directions. The header above it is the asset-value verdict;
 * this caption explains why the overall action may differ. */
export function recommendationCaption(result, team, recommendation = recommendationFor(result)) {
  if (!result || !recommendation) return "";
  const valueGap = num(result.valueToA) - num(result.valueToB);
  const weekly = num(result.weeklyDeltaA);
  const depth = num(result.depthDeltaA);
  if (recommendation.action === "FLEECE") {
    return `${teamName(team)} loses ${Math.round(Math.abs(valueGap))} value points`;
  }
  if (valueGap >= 0 && weekly < 0) return `Value win · lineup ${signed(weekly)} / wk${depth > .2 ? ` · depth ${signed(depth)}` : ""}`;
  if (valueGap < 0 && weekly > 0) return `Lineup ${signed(weekly)} / wk · ${Math.round(Math.abs(valueGap))} value premium`;
  return `For ${teamName(team)}`;
}

function playerRow(player, side, checked) {
  const search = `${player.name} ${player.position} ${player.nflTeam}`.toLowerCase();
  const signal = analyzerPlayerSignal(player);
  return `<label class="td-player ${checked ? "is-picked" : ""}" data-td-player-row data-trade-player="${esc(player.id)}" data-search="${esc(search)}">
    <input type="checkbox" data-td-pick="${side}" value="${esc(player.id)}" ${checked ? "checked" : ""}>
    ${playerPortrait(player)}
    <span class="td-player-copy">
      <b>${esc(player.name)}</b>
      <small>${esc([player.position, player.nflTeam, signal, `${Math.round(num(player.expectedPoints))} season pts`].filter(Boolean).join(" · "))}</small>
    </span>
    <span class="td-value">${Math.round(num(player.tradeValue))}</span>
  </label>`;
}

function selectedPlayersMarkup(picked, pool, side,parties=[],destinations={}) {
  if (!picked.size) return `<span class="td-selected-empty">No players selected.</span>`;
  return [...picked].map(id => {
    const player = pool.get(String(id));
    return `<div class="td-selected-player" data-trade-player="${esc(id)}"><div class="td-selected-identity"><button type="button" data-td-replace-pick="${esc(side)}" data-player-id="${esc(id)}" aria-label="Replace ${esc(player?.name||id)}" aria-haspopup="dialog">${player?playerPortrait(player):''}<span class="td-selected-name">${esc(player?.name||id)}</span><small>Swap</small></button><button type="button" data-td-remove-pick="${esc(side)}" data-player-id="${esc(id)}" aria-label="Remove ${esc(player?.name||id)}"><i aria-hidden="true">×</i></button></div>${parties.length>2||!destinations[id]?`<label class="td-recipient"><span>To</span><select data-td-destination="${esc(id)}" aria-label="Who receives ${esc(player?.name||id)}" aria-invalid="${!destinations[id]}"><option value="" ${!destinations[id]?'selected':''}>Choose team</option>${parties.filter((_,index)=>index!==Number(side)).map(t=>`<option value="${esc(t.id)}" ${String(t.id)===String(destinations[id])?'selected':''}>${esc(teamName(t))}</option>`).join('')}</select></label>`:''}</div>`;
  }).join("");
}

function sideList(team, pool, picked, side, label, filter = '',parties=[],destinations={},rosterOpen=false) {
  const players = (team?.playerIds || []).map(id => pool.get(String(id))).filter(Boolean)
    .sort((a, b) => num(b.tradeValue) - num(a.tradeValue));
  return `<div class="td-side">
    <div class="td-side-head">
      <div><small>${esc(label || (side === "a" ? "YOU SEND" : "YOU GET"))}</small>
      <strong>${esc(teamName(team))}</strong></div>
      <span class="td-picked-count" data-td-count="${side}">${picked.size} picked</span>
    </div>
    <div class="td-selected" data-td-selected="${side}">${selectedPlayersMarkup(picked, pool, side,parties,destinations)}</div>
    <details class="td-roster" data-td-roster="${side}"${rosterOpen?' open':''}><summary>Add players <small>${players.length} on roster</small></summary>
    <label class="td-search"><span class="sr-only">Search ${esc(teamName(team))}</span><input type="search" data-td-filter="${side}" value="${esc(filter)}" placeholder="Search players" autocomplete="off"></label>
    <div class="td-list">${players.map(p => playerRow(p, side, picked.has(String(p.id)))).join("")
      || `<p class="td-empty">No rated players on this roster.</p>`}</div></details>
  </div>`;
}

/*
  THE DFLYZER.

  "Why the model makes this call" over four politely-worded observations was
  accurate and nobody read it. This is a league that keeps receipts; a tool
  that tells you a trade is bad should say so in a voice somebody will
  actually screenshot.

  THE RULE, AND IT IS THE WHOLE RULE: the voice changes, the numbers do not.
  Every remark below is welded to a figure evaluateTrade() computed - value
  gap, fairness band, weekly lineup delta, package sizes, position need - and
  the figure is printed in the same sentence that mocks you for it. Trash talk
  with a citation is funny. Trash talk without one is just noise, and the
  first time the DFLyzer calls a fair trade a robbery it stops being worth
  reading.

  Weighted rather than push-ordered: a genuine fleecing has to lead, and on a
  boring even swap the interesting remark is whatever else is true.
*/
export function tradeReasons(result, teamA, teamB, pool, sendA, sendB) {
  if (result?.projectionEvidence?.missing?.length) return [{ tone: 'warn', title: 'No clean call yet.', copy: `Missing projections and production for ${result.projectionEvidence.missing.join(', ')}. Review those players before calling this a win or a fleece.` }];
  const confidence=tradeConfidence(result);
  if(confidence&&confidence.level!=='strong')return [{tone:'warn',title:confidence.needsReview?'Hold the victory lap.':'Close call. Save the robbery speech.',copy:`${confidence.reasons.join(' ')} Check the evidence before talking shit.`}];
  const incoming = sendB.map(id => pool.get(String(id))).filter(Boolean);
  const outgoing = sendA.map(id => pool.get(String(id))).filter(Boolean);
  const need = teamA?.need;
  const usefulIncoming = new Set((result.usefulIncomingA || sendB).map(String));
  const fillsNeed = need && incoming.some(player => usefulIncoming.has(String(player.id)) && player.position === need);
  const givesStrength = teamA?.strength && outgoing.some(player => player.position === teamA.strength);
  const valueGap = num(result.valueToA) - num(result.valueToB);
  const gap = Math.abs(valueGap).toFixed(1);
  const fairness = num(result.fairness);
  const bestIn = Math.max(0, ...incoming.map(player => num(player.tradeValue)));
  const bestOut = Math.max(0, ...outgoing.map(player => num(player.tradeValue)));
  const weakIncoming = incoming.filter(player => num(player.tradeValue) < bestOut * .5).length;
  const quantityTrap = sendA.length === 1 && sendB.length >= 2
    && weakIncoming >= 2 && valueGap < 0 && fairness < 75;
  const them = teamName(teamB);
  const reasons = [];
  if(!worthwhileTradeCoverage(result,{firstOnly:true})){
    const link=result.rosterSafeguards[0].lostHandcuffs[0],backup=pool.get(String(link.playerId)),starter=pool.get(String(link.starterId));
    reasons.push({tone:'warn',weight:116,title:'Keep your RB insurance.',copy:`${backup?.name||link.playerId} covers ${starter?.name||link.starterId}. This adds ${signed(result.weeklyDeltaA)} points per week to your starters.`});
  }
  if(result.comparableStarPremium)reasons.push({tone:'warn',weight:105,title:'Similar star. Extra player. Check the price.',
    copy:'The main players have comparable forecast and value ratings. Adding useful depth is a premium for a small upgrade, not a steal. Try the stars straight up or ask for something back.'});
  if(result.incomingEvidence&&result.outgoingEvidence&&result.fairness>=72&&result.fairness<88&&result.incomingEvidence.low<=result.outgoingEvidence.high&&result.outgoingEvidence.low<=result.incomingEvidence.high)reasons.push({tone:'warn',weight:103,title:'Close call. Don’t declare a robbery.',copy:'The value sensitivity ranges overlap. The model leans one way, but the current evidence does not establish a clear winner.'});
  if(result.projectionEvidence?.injuries?.length||result.projectionEvidence?.fallback?.length)reasons.push({tone:'warn',weight:112,title:'Check the assumptions before talking shit.',copy:'An injury designation or missing season projection makes this estimate less certain. Review the selected-player evidence before calling anyone a winner.'});
  if(result.projectionEvidence?.stale?.length)reasons.push({tone:'warn',weight:110,title:'The data needs a fresh look.',copy:`Stale inputs affect ${result.projectionEvidence.stale.join(', ')}. Review current news before treating this as a win.`});

  /* ---- who is fleecing whom ------------------------------------------ */
  if (fairness < 55 && valueGap > 0) {
    reasons.push({ tone: "good", weight: 100,
      title: "You are committing the robbery. Hit accept.",
      copy: `${fairness}% balance with ${gap} value points coming your way. Take the money, kill the headlights, and get the hell out before they realize what they signed.` });
  } else if (fairness < 55) {
    reasons.push({ tone: "bad", weight: 100,
      title: "FLEECE. They are robbing your ass blind.",
      copy: `${fairness}% balance and ${gap} value points walking out the door. ${them} is trying to leave with your best shit while you thank them for the privilege. Reject this garbage.` });
  } else if (Math.abs(valueGap) < 4) {
    reasons.push({ tone: "neutral", weight: 70,
      title: "Fair as hell. Weird, but fine.",
      copy: `${gap} value points between the packages at ${fairness}% balance. Boring as hell, annoyingly responsible, and perfectly fine. Shake hands.` });
  } else if (valueGap > 0) {
    reasons.push({ tone: "good", weight: 84,
      title: "Damn, you actually won this one.",
      copy: `The incoming side grades ${gap} player-value points higher, at ${fairness}% balance. A sexy little piece of business without getting reckless.` });
  } else if (result.weeklyDeltaA >= .25) {
    reasons.push({ tone: "warn", weight: 86,
      title: result.weeklyDeltaA >= 1 ? "You are buying points at a premium." : "It helps the lineup, but you are overpaying.",
      copy: `Your lineup gains ${signed(result.weeklyDeltaA)} points a week, but your outgoing package grades ${gap} value points higher at ${fairness}% balance. The upgrade is real; the price is the problem. Ask for something back or pay less.` });
  } else {
    reasons.push({ tone: "bad", weight: 84,
      title: "This deal is dogshit. Stop negotiating.",
      copy: `Your outgoing side grades ${gap} player-value points higher, at ${fairness}% balance. You are paying the dumbass tax so ${them} can upgrade for free.` });
  }

  /* ---- what it does to the only lineup you can actually start -------- */
  if (result.weeklyDeltaA >= .25) {
    reasons.push({ tone: "good", weight: 76,
      title: "Your Sundays just got sexier.",
      copy: `The best legal lineup projects ${signed(result.weeklyDeltaA)} points a week after this. That is real production, not horny spreadsheet math.` });
  } else if (result.weeklyDeltaA <= -1.5) {
    reasons.push({ tone: "bad", weight: 80,
      title: "Congrats, you paid to suck more.",
      copy: `The best legal lineup projects ${signed(result.weeklyDeltaA)} points a week after this. That is competitive self-harm with paperwork.` });
  } else if (result.weeklyDeltaA <= -.25) {
    /* Banded, because the same sentence over −0.3 and over −6.0 makes the
       DFLyzer sound like it cannot read its own numbers - and the moment it
       oversells one of them, nobody believes the next one either. */
    reasons.push({ tone: "warn", weight: 66,
      title: "A small kick in the ass.",
      copy: `${signed(result.weeklyDeltaA)} points a week. A bruise, not a funeral—but you had better be getting long-term value for the pain.` });
  } else {
    reasons.push({ tone: "neutral", weight: 58,
      title: "All that work for jack shit.",
      copy: `${signed(result.weeklyDeltaA)} points a week. All that tapping for jack shit on Sunday, so make sure the roster shape is actually the point.` });
  }

  /* ---- usable depth, not decorative roster volume ------------------- */
  if (num(result.depthDeltaA) >= .35) {
    reasons.push({ tone: "good", weight: 69,
      title: "The depth actually has a job.",
      copy: `Your usable bench improves ${signed(result.depthDeltaA)} points a week after cuts. These are insurance pieces, not decorative names.` });
  } else if (num(result.depthDeltaA) <= -.35) {
    reasons.push({ tone: "warn", weight: 69,
      title: "Your bench gets thinner too.",
      copy: `Usable depth falls ${signed(result.depthDeltaA)} points a week. The starting-lineup result is not the only damage here.` });
  }

  const deadPieces = [...(result.cutIncomingA || []), ...(result.surplusIncomingA || [])];
  if (deadPieces.length) {
    const names = deadPieces.map(id => pool.get(String(id))?.name).filter(Boolean);
    reasons.push({ tone: "warn", weight: 88,
      title: deadPieces.length === 1 ? "One incoming name has no damn job." : `${deadPieces.length} incoming names have no damn job.`,
      copy: `${names.join(", ") || `${deadPieces.length} package pieces`} ${deadPieces.length === 1 ? "does" : "do"} not crack your starters or useful depth after roster cuts. Their asset prices still count, but extra names are not extra starting points.` });
  }

  /* ---- a real player for spare parts --------------------------------- */
  if (quantityTrap) {
    const title = sendB.length >= 4
      ? "They emptied the roster toilet and called it a package"
      : sendB.length === 3
        ? "Three bench turds in a trench coat are not a starter"
        : "Two pieces of shit still do not make a star";
    reasons.push({ tone: "bad", weight: 92, title,
      copy: `${them} sent ${sendB.length} names, but the best is worth ${bestIn} against the ${bestOut} leaving your roster. This shit sandwich still costs you ${gap} value points.` });
  } else if (bestIn >= bestOut * 1.8 && bestOut > 0) {
    reasons.push({ tone: "good", weight: 74,
      title: "Less crap, more star power.",
      copy: `Your best piece out is worth ${bestOut}; the best coming back is worth ${bestIn}. That is grown-ass roster construction: turn clutter into someone opponents fear.` });
  } else if (bestOut >= bestIn * 1.8 && bestIn > 0) {
    reasons.push({ tone: "bad", weight: 78,
      title: "You are selling a stud for spare change.",
      copy: `Out goes a ${bestOut}; back comes a ${bestIn} as the headline piece. That is how you wake up with regret and three waiver-wire chores.` });
  }

  /* ---- the hole, and the thing you are selling to plug it ------------ */
  if (fillsNeed) {
    reasons.push({ tone: "good", weight: 72,
      title: `Your ${need} room finally stops sucking.`,
      copy: `${incoming.filter(player => player.position === need).map(player => `${player.name} (${num(player.tradeValue)})`).join(" and ")} lands in the worst unit on your roster. Your ugly-ass ${need} room finally looks playable.` });
  }
  if (givesStrength) {
    reasons.push({ tone: "warn", weight: 68,
      title: `You fixed one hole by opening another dumb one.`,
      copy: `${outgoing.filter(player => player.position === teamA.strength).map(player => `${player.name} (${num(player.tradeValue)})`).join(" and ")} comes from ${teamA.strength}, currently the one damn thing your roster does well.` });
  }

  /* ---- roster arithmetic --------------------------------------------- */
  if (sendB.length > sendA.length && !quantityTrap) {
    reasons.push({ tone: "warn", weight: 54,
      title: `${sendB.length} bodies in. Check the damn quality.`,
      copy: `Those ${sendB.length} incoming pieces count only if they beat the players they displace. Otherwise you traded for extra asses and a cut-day headache.` });
  }

  /* ---- and the part nobody wants to hear ------------------------------ */
  if (result.weeklyDeltaB > .35) {
    reasons.push({ tone: "warn", weight: 62,
      title: `${them} is getting off on this too.`,
      copy: `Their lineup gains ${signed(result.weeklyDeltaB)} a week too. Everybody can leave happy—just make sure they are not getting the better orgasm.` });
  } else if (result.weeklyDeltaB <= -.4 && result.weeklyDeltaA > 0) {
    reasons.push({ tone: "neutral", weight: 60,
      title: `${them} would have to be drunk.`,
      copy: `Their lineup drops ${Math.abs(num(result.weeklyDeltaB)).toFixed(1)} a week. Sending it is free; expecting a yes is drunk-text confidence.` });
  }

  return reasons.sort((a, b) => b.weight - a.weight).slice(0, 4);
}

/*
  THE DEAL TICKET.

  This was .td-verdict: a recommendation chip beside a bigger word, a bare
  fairness percentage, two "scales", two impact cells and the reasons. It
  contained the right facts in the wrong order - the loudest thing on it was
  "Balanced" or "Clear winner", not the actual advice, and 68% balance means
  nothing to a reader who does not know that 88+ is even and under 55 is
  lopsided.

  It is a document now. Two columns totalled like an invoice, so "who gave up
  more" is arithmetic you can see rather than a percentage you have to trust;
  the call stamped across the middle at 34px, because it is the answer to the
  only question this page is ever asked; and the balance drawn against
  verdictFor()'s real bands instead of printed as a number.

  It is also the same shape as the Sportsbook entry card, which is already the
  app's idea of "a thing that records a wager" - and a trade is a wager on two
  rosters. That is what makes it shareable, and a trade argument happens in the
  group chat, not on this page.
*/
function packageRows(ids, pool, side) {
  const players = ids.map(id => pool.get(String(id))).filter(Boolean)
    .sort((a, b) => num(b.tradeValue) - num(a.tradeValue));
  if (!players.length) return `<div class="td-item is-empty"><span><b>Nobody yet</b></span></div>`;
  return players.map(player => `<div class="td-item" data-trade-player="${esc(player.id)}">
    ${playerPortrait(player)}<span class="td-item-copy"><button type="button" data-td-replace-pick="${side}" data-player-id="${esc(player.id)}" aria-label="Replace ${esc(player.name)}" aria-haspopup="dialog">${esc(player.name)}</button><small>${esc(player.position)} &middot; ${esc(player.nflTeam)}</small></span>
    <span class="td-item-value" aria-label="${Math.round(num(player.tradeValue))} trade value">${Math.round(num(player.tradeValue))}</span>
  </div>`).join("");
}

/* The marker's position IS the fairness number, and the bands behind it are
   verdictFor()'s thresholds - so where the needle sits and what the headline
   calls it cannot disagree. */
function balanceMeter(fairness) {
  const at = Math.max(0, Math.min(100, num(fairness)));
  return `<div class="td-balance">
    <b class="td-balance-label">${at}% balance</b><div class="td-balance-track"><i style="left:${at}%" aria-hidden="true"></i></div>
    <div class="td-balance-scale"><span>Lopsided</span><span>Even split</span></div>
  </div>`;
}

function reasonList(reasons) {
  return `<p class="td-top-take">${esc(reasons[0]?.title||'')}</p>`;
}

function evidenceMarkup(result) {
  result=tradePerspective(result);
  const evidence = result.projectionEvidence;
  if (!evidence) return '';
  return `<details class="td-data-context td-deal-evidence"><summary><span>Player stats</span><small>${esc(evidence.label)}</small></summary>
    ${evidence.missing.length ? `<p>Missing data: ${esc(evidence.missing.join(', '))}</p>` : ''}
    ${evidence.fallback.length ? `<p>Production fallback: ${esc(evidence.fallback.join(', '))}</p>` : ''}
    ${evidence.injuries.length ? `<p>Injury flags: ${esc(evidence.injuries.join(', '))}</p>` : ''}
    ${evidence.stale?.length?`<p>Stale inputs: ${esc(evidence.stale.join(', '))}</p>`:''}
    <section class="td-player-evidence" aria-label="Selected player evidence">${(evidence.players||[]).map(p=>{
      const fmt=v=>v==null?'Unavailable':Number(v).toFixed(1),sample=p.consistency||{};
      return `<article><h3 data-ui-name title="${esc(p.name)}">${esc(p.name)}</h3><p>${esc([p.position,p.nflTeam,p.injuryStatus||'No injury designation',p.practiceParticipation].filter(Boolean).join(' · '))}</p><dl>
        <div><dt>Projected ROS points / game</dt><dd>${fmt(p.tradePerGame)}</dd></div>
        ${p.valueContext?.roleChange?`<div><dt>Workload</dt><dd>${p.valueContext.roleChange==='expanded'?'Rising role':'Reduced role'}</dd></div>`:''}
        ${p.valueContext?.injurySetback?`<div><dt>Availability</dt><dd>New injury setback</dd></div>`:''}
        ${p.valueContext?.quarterback?`<div><dt>Quarterback</dt><dd class="td-context-identity"><span data-ui-name title="${esc(p.valueContext.quarterback.quarterbackName)}">${esc(p.valueContext.quarterback.quarterbackName)}</span><span>· ${esc(p.valueContext.quarterback.status)}</span></dd></div>`:''}
        ${p.expert?`<div><dt>Expert ROS rank</dt><dd>#${p.expert.rank} · ${esc(p.expert.position)}${p.expert.positionRank}${p.expertWeight?'':' · excluded'}</dd></div><div><dt>Expert rank range</dt><dd>${p.expert.minRank}–${p.expert.maxRank}</dd></div>${p.expertDisagreement?`<div><dt>DFL forecast rank</dt><dd>${esc(p.position)}${p.modelPositionRank} · disagrees with experts</dd></div>`:''}`:`<div><dt>Expert ROS rank</dt><dd>No verified match</dd></div>`}
        <div><dt>Season points / game</dt><dd>${fmt(p.currentPerGame)} · ${p.currentGames||0} games</dd></div>
        <div><dt>Recent points / game</dt><dd>${fmt(p.recentAverage)} · ${p.recentGames||0} games</dd></div>
        <div><dt>Weekly floor / ceiling</dt><dd>${sample.games>=3?`${fmt(sample.floor)} / ${fmt(sample.ceiling)}`:'Not enough games'}</dd></div>
        <div><dt>Targets / carries per game</dt><dd>${fmt(p.targetsPerGame)} / ${fmt(p.carriesPerGame)}</dd></div>
        <div><dt>This week</dt><dd>${esc(p.noGameProjected?'No game projected':p.opponent||'Opponent unavailable')}</dd></div>
      </dl></article>`;
    }).join('')}</section>
    ${expertSourceMarkup(evidence.expert,esc,true)}
  </details>`;
}

function idleTicket() {
  return `<div class="td-ticket is-idle">
    <div class="td-ticket-head">
      <small>Trade overview</small>
      <h2>No deal yet</h2>
      <span>Pick players from each team.</span>
    </div>
  </div>`;
}

function ticketHeader(result,team,recommendation,label='Trade verdict'){
  const caption=recommendationCaption(result,team,recommendation),contextOnly=caption===`For ${teamName(team)}`;
  return `<header class="td-ticket-head"><small>${label}</small><div class="td-stamp is-compact is-${recommendation.tone}"><h2><strong>${recommendation.action==='REVIEW'?'Check data':recommendation.action}</strong></h2><span${contextOnly?' class="sr-only"':''}>${esc(caption)}</span></div></header>`;
}

function ticketMarkup(result, teamA, teamB, pool, sendA, sendB) {
  if (!result) return idleTicket();
  const v = verdictFor(result);
  const recommendation = recommendationFor(result);
  const winner = v.who === "a" ? teamA : v.who === "b" ? teamB : null;
  const reasons = tradeReasons(result, teamA, teamB, pool, sendA, sendB);
  const need = teamA?.need;
  const incoming = sendB.map(id => pool.get(String(id))).filter(Boolean);
  const fills = need ? incoming.filter(player => player.position === need) : [];
  /* Value and lineup are reported separately and never averaged: a fair trade
     that helps only one starting lineup is a real and common shape, and
     blending the two into one score would hide exactly that. */
  return `<div class="td-ticket is-${v.tone}" data-trade-reading>
    ${ticketHeader(result,teamA,recommendation)}

    <div class="td-cols">
      <section class="td-col" aria-label="You send">
        <header class="td-package-head"><small>You send</small><strong data-ui-name title="${esc(teamName(teamA))}">${esc(teamName(teamA))}</strong></header>
        ${packageRows(sendA, pool, 0)}
        <div class="td-total"><small>Value out</small><b>${Math.round(num(result.valueToB))}</b></div>
      </section>
      <section class="td-col" aria-label="You receive">
        <header class="td-package-head"><small>You receive</small><strong data-ui-name title="${esc(teamName(teamB))}">${esc(teamName(teamB))}</strong></header>
        ${packageRows(sendB, pool, 1)}
        <div class="td-total"><small>Value in</small><b class="td-in">${Math.round(num(result.valueToA))}</b></div>
      </section>
    </div>
    ${tradeDecisionMarkup(result,pool,{parties:[teamA,teamB]})}
    <details class="td-data-context td-impact-details"><summary>Depth &amp; roster fit</summary>
    <div class="td-lines">
      <div class="td-line"><span>Your lineup</span><b class="${result.weeklyDeltaA >= 0 ? "is-up" : "is-down"}">${signed(result.weeklyDeltaA)} avg/wk</b></div>
      <div class="td-line"><span>Your usable depth</span><b class="${num(result.depthDeltaA) >= 0 ? "is-up" : "is-down"}">${signed(result.depthDeltaA)} avg/wk</b></div>
      <div class="td-line"><span>${esc(teamName(teamB))} lineup</span><b class="${result.weeklyDeltaB >= 0 ? "is-up" : "is-down"}">${signed(result.weeklyDeltaB)} avg/wk</b></div>
      <div class="td-line"><span>${esc(teamName(teamB))} depth</span><b class="${num(result.depthDeltaB) >= 0 ? "is-up" : "is-down"}">${signed(result.depthDeltaB)} avg/wk</b></div>
      ${need ? `<div class="td-line"><span>Fills your ${esc(need)} need</span><b class="${fills.length ? "is-up" : "is-down"}">${fills.length ? `${esc(fills.map(p => p.name).join(", "))} &check;` : "No"}</b></div>` : ""}
    </div></details>

    <details class="td-data-context td-impact-details"><summary>Value balance</summary>${balanceMeter(result.fairness)}</details>
    ${confidenceMarkup(result,esc,true)}${evidenceMarkup(result)}
    ${reasonList(reasons)}
  </div>`;
}

/*
  THREE OR MORE PARTIES.

  Two columns cannot hold a three-way, so the packages become a run of
  "from → to" rows and the stamp, the lines and the reasoning are unchanged -
  they are all stated from the first party's point of view either way, which
  is what "RECOMMENDATION FOR" always meant.
*/
function multiTicketMarkup(result, parties, pool, sends) {
  if (!result) return idleTicket();
  const perspective=tradePerspective(result),v=verdictFor(perspective),recommendation=recommendationFor(perspective);
  const incoming=result.receives?.[0]||sends.at(-1),others={team_name:'Other members'};
  const reasons=tradeReasons(perspective,parties[0],others,pool,sends[0],incoming);
  return `<div class="td-ticket is-${v.tone}" data-trade-reading>
    ${ticketHeader(perspective,parties[0],recommendation,`${parties.length}-team verdict`)}

    <div class="td-legs">
      ${parties.map((from,index)=>`<div class="td-leg"><small>${esc(teamName(from))} SENDS</small>${sends[index].map(id=>`<div class="td-routed-player">${packageRows([id],pool,index)}<small>→ ${esc(teamName(parties.find(t=>String(t.id)===String(result.destinations?.[id]||parties[(index+1)%parties.length].id))))}</small></div>`).join('')}<div class="td-total"><small>Value out</small><b>${num(result.outgoingValues?.[index]??result.values[(index+1)%parties.length])}</b></div><div class="td-total"><small>Value in</small><b>${num(result.values[index])}</b></div></div>`).join('')}
    </div>

    ${tradeDecisionMarkup(result,pool,{parties})}
    <details class="td-data-context td-impact-details"><summary>Depth &amp; roster fit</summary>
    <div class="td-lines">
      ${parties.map((party, index) => `<div class="td-line"><span>${esc(teamName(party))} lineup</span><b class="${result.weeklyDeltas[index] >= 0 ? "is-up" : "is-down"}">${signed(result.weeklyDeltas[index])} avg/wk</b></div><div class="td-line"><span>${esc(teamName(party))} depth</span><b class="${num(result.depthDeltas?.[index]) >= 0 ? "is-up" : "is-down"}">${signed(result.depthDeltas?.[index])} avg/wk</b></div>`).join("")}
    </div></details>

    <details class="td-data-context td-impact-details"><summary>Value balance</summary>${balanceMeter(result.fairness)}</details>
    ${confidenceMarkup(result,esc,true)}${evidenceMarkup(result)}
    ${reasonList(reasons)}
  </div>`;
}

export function tradeDeskMarkup(team, teams, pool, state) {
  state.memberIds ||= state.partnerId ? [state.partnerId] : [];
  state.sends ||= [state.sendA || new Set(), state.sendB || new Set()];
  if (state.editing == null) state.editing = true;
  const available = teams.filter(item => item.id !== team.id);
  const validIds = state.memberIds.filter((id, index, ids) => available.some(item => String(item.id) === String(id)) && ids.findIndex(other => String(other) === String(id)) === index);
  if (!validIds.length && available[0]) validIds.push(available[0].id);
  state.memberIds = validIds;
  const parties = [team, ...validIds.map(id => teams.find(item => String(item.id) === String(id))).filter(Boolean)];
  while (state.sends.length < parties.length) state.sends.push(new Set());
  state.sends.length = parties.length;
  state.destinations=reconcileTradeDestinations(parties,state.sends,state.destinations);
  const selectors = validIds.map((id, index) => {
    const usedElsewhere = new Set(validIds.filter((_, otherIndex) => otherIndex !== index).map(String));
    return `<div class="td-member-control"><label class="ta-inline-select"><span>${index === 0 ? "Trade with" : `Member ${index + 2}`}</span><select data-td-member="${index}">${available.filter(item => !usedElsewhere.has(String(item.id))).map(item => `<option value="${esc(item.id)}" ${String(item.id) === String(id) ? "selected" : ""}>${esc(teamName(item))}</option>`).join("")}</select></label>${index ? `<button type="button" class="td-remove-member" data-td-remove-member="${index}" aria-label="Remove ${esc(teamName(parties[index + 1]))}">×</button>` : ""}</div>`;
  }).join("");
  const add = parties.length < Math.min(8,teams.length) ? `<button type="button" class="btn ghost small td-add-member" data-td-add-member>+ Add member</button>` : "";
  const multi = parties.length > 2;
  return `<div class="td-offer-import"><button type="button" class="linkbtn" data-td-import>Paste a Sleeper offer</button></div><div class="td-edit-bar" data-td-edit-bar hidden><button type="button" class="td-edit-package" data-td-review aria-label="Review full trade"><span data-td-edit-send></span><span data-td-edit-receive></span></button><button type="button" class="linkbtn" data-td-undo hidden>Undo</button><p data-td-edit-status role="status"></p></div><details class="td-builder"${state.editing ? " open" : ""}>
      <summary><span>Build your trade</span><i aria-hidden="true"></i></summary>
      <div class="td-builder-body">
        <div class="td-party-controls">${selectors}${add}</div>
        <div class="td-package-limit" data-td-limit><span><b data-td-total-count>${tradePlayerCount(state.sends)}</b> of ${MAX_TRADE_PLAYERS} players selected</span></div>
        <section class="td-routing-board" data-td-routing-board aria-label="Trade destinations" hidden></section><p class="sr-only" data-td-route-announcement role="status" aria-atomic="true"></p>
        <div class="td-board ${multi ? "is-multi" : ""}" style="--td-party-count:${parties.length}">
          ${parties.map((party, index) => sideList(party, pool, state.sends[index], String(index), multi ? `${teamName(party)} sends` : index ? "YOU GET" : "YOU SEND", state.filters?.[index] || "",parties,state.destinations,state.rosterOpen?.[index])).join("")}
        </div>
        <div class="td-actions"><button type="button" class="btn ghost small" data-td-clear>Clear trade</button></div>
      </div>
    </details>
    <div data-td-verdict>${multi ? multiTicketMarkup(null) : ticketMarkup(null)}</div>`;
}

/**
 * Wire a rendered trade desk. Repaints only the verdict on each change, so
 * building a deal never redraws the report underneath it.
 */
export function mountTradeDesk(root, { team, teams, pool, state, onPartnerChange, onDeal,lockedIds=[],receivePositions,excludedSendIds=[] }) {
  if (!root) return;
  const verdictHost = root.querySelector("[data-td-verdict]"),connection=createTradeConnection();
  let currentDeal=null,counters=[],revision=0,undo=null,stopped=false,stopReplacement=()=>{},stopImport=()=>{};
  root.querySelector(".td-builder")?.addEventListener("toggle", event => {
    state.editing = event.currentTarget.open;syncEditBar();
  });
  const partiesOf = () => [team, ...state.memberIds.map(id => teams.find(item => String(item.id) === String(id))).filter(Boolean)];

  const remember=()=>{undo=tradeEditSnapshot(partiesOf(),state)};
  const routingBoard=mountTradeRoutingBoard(root.querySelector('[data-td-routing-board]'),{getParties:partiesOf,getState:()=>state,pool,onMove:(id,to)=>{
    remember();const origins=connection.capture(root.querySelector(`[data-td-routing-board] [data-trade-player="${CSS.escape(id)}"]`));
    state.destinations[id]=to;syncSelectionUi();update();connection.play(origins,root.querySelector('[data-td-routing-board]'));
    root.querySelector('[data-td-route-announcement]').textContent=`${pool.get(id)?.name||id} to ${teamName(partiesOf().find(t=>String(t.id)===to))}`;
  }});

  const syncEditBar=()=>{
    const bar=root.querySelector('[data-td-edit-bar]');if(!bar)return;
    bar.hidden=(!tradePlayerCount(state.sends)&&!undo)||!root.querySelector('.td-builder')?.open;
    const nameList=ids=>{const names=[...ids].map(id=>pool.get(String(id))?.name||id);return names.length?`${names[0]}${names.length>1?' +'+(names.length-1):''}`:'Choose players'};
    const received=currentDeal?.receives?.[0]||state.sends.slice(1).flatMap(ids=>[...ids].filter(id=>String(state.destinations?.[id])===String(team.id)));
    root.querySelector('[data-td-edit-send]').innerHTML=`<small>You send</small><b>${esc(nameList(state.sends[0]))}</b>`;
    root.querySelector('[data-td-edit-receive]').innerHTML=`<small>You receive</small><b>${esc(nameList(received))}</b>`;
    const p=tradePerspective(currentDeal?.result);
    root.querySelector('[data-td-edit-status]').textContent=p?`${Math.round(p.fairness)}% balance · Your lineup ${signed(p.weeklyDeltaA)} / wk`:`${tradePlayerCount(state.sends)} players · Finish the package`;
    root.querySelectorAll('[data-td-undo]').forEach(button=>button.hidden=!undo);
  };
  const syncSelectionUi = () => {
    const total = tradePlayerCount(state.sends), full = total >= MAX_TRADE_PLAYERS;
    const totalNode = root.querySelector("[data-td-total-count]");
    if (totalNode) totalNode.textContent = String(total);
    root.querySelector("[data-td-limit]")?.classList.toggle("is-full", full);
    const parties=partiesOf();state.destinations=reconcileTradeDestinations(parties,state.sends,state.destinations);
    state.sends.forEach((set, index) => {
      const count = root.querySelector(`[data-td-count="${index}"]`);
      if (count) count.textContent = `${set.size} picked`;
      const tray = root.querySelector(`[data-td-selected="${index}"]`);
      if (tray) tray.innerHTML = selectedPlayersMarkup(set, pool, String(index),parties,state.destinations);
    });
    root.querySelectorAll("[data-td-pick]").forEach(box => {box.checked=!!state.sends[Number(box.dataset.tdPick)]?.has(box.value);box.closest(".td-player")?.classList.toggle("is-picked",box.checked);box.disabled = full && !box.checked; });
  };

  /*
    onDeal hands the page whatever the ticket is currently showing, so the
    Share button can render a card from it. Passing the evaluated result
    rather than re-deriving it is the point: a shared image that disagreed
    with the ticket above it would be worse than no image.
  */
  const update=()=>{
    const y=scrollY,open=new Set([...verdictHost.querySelectorAll('details[open]')].map(node=>node.className+'|'+[...verdictHost.querySelectorAll('details')].filter(n=>n.className===node.className).indexOf(node)));
    const previous=[...verdictHost.querySelectorAll('.td-decision dd')].map(n=>n.textContent);
    const parties=partiesOf(),sends=state.sends.map(set=>[...set]);revision++;counters=[];
    currentDeal=evaluateTradeDeal(parties,sends,pool,state.destinations);
    const result=currentDeal?.result,issue=tradeRoutingIssue(parties,sends,state.destinations);
    const missingNames=issue?.teamIds?.map(id=>teamName(parties.find(t=>String(t.id)===id))).join(', ');
    const routingMessage=issue?.kind==='senders'?`Select players from ${missingNames}.`:issue?.kind==='recipients'?`Choose a recipient for ${issue.playerIds.length} player${issue.playerIds.length===1?'':'s'}.`:issue?.kind==='receivers'?`${missingNames} ${issue.teamIds.length===1?'needs':'need'} a player coming back.`:'Review the selected players and recipients.';
    verdictHost.innerHTML=(parties.length>2?multiTicketMarkup(result,parties,pool,sends):ticketMarkup(result,team,parties[1],pool,...sends))
      +(currentDeal?lineupComparisonMarkup(currentDeal,pool)+`<details class="td-data-context" data-td-weekly><summary>Next four weeks</summary><div data-td-weekly-body></div></details>`:sends.some(ids=>ids.length)?`<p class="td-projection-note" role="status" data-td-routing-status>${esc(routingMessage)}</p>`:'')
      +`<div class="td-deal-tools"><button type="button" class="btn ghost small" data-td-undo hidden>Undo last change</button><button type="button" class="btn ghost small" data-td-find-counter ${currentDeal?'':'disabled'}>Find counters</button><button type="button" class="btn ghost small" data-td-save-proposal ${currentDeal?'':'disabled'}>Save for comparison</button></div><div data-td-counter-results role="region" aria-label="Counteroffer suggestions" aria-live="polite"></div>`;
    const impact=verdictHost.querySelector("[data-td-lineup-impact]"),decision=verdictHost.querySelector(".td-decision");
    if(impact&&decision)verdictHost.querySelector('.td-ticket').after(impact);
    verdictHost.querySelectorAll('details').forEach((node,i)=>{if(open.has(node.className+'|'+[...verdictHost.querySelectorAll('details')].filter(n=>n.className===node.className).indexOf(node)))node.open=true});
    verdictHost.querySelectorAll('.td-decision dd').forEach((node,i)=>{if(previous[i]&&previous[i]!==node.textContent)animateUi(node,[{opacity:.55,transform:'translateY(2px)'},{opacity:1,transform:'translateY(0)'}],{duration:180})});
    window.scrollTo({top:y,behavior:'instant'});syncEditBar();routingBoard.update();onDeal?.(currentDeal);
  };

  root.addEventListener('toggle',async event=>{
    const section=event.target;
    if(!section.matches('[data-td-weekly]')||!section.open||section.dataset.loaded)return;
    const deal=currentDeal,at=revision,host=section.querySelector('[data-td-weekly-body]'),player=[...pool.values()][0];
    section.dataset.loaded='true';host.innerHTML='<p role="status">Loading NFL schedule…</p>';
    try{
      const schedules=await loadTradeWeekSchedules(player?.tradeSeason,player?.tradeWeek);
      if(!root.isConnected||revision!==at||!section.isConnected)return;
      const rows=tradeWeeklyOutlook(deal,pool,schedules);
      host.innerHTML=rows.length?rows.map(row=>`<section class="td-week-outlook"><h3>Week ${row.week}</h3>${!row.available?'<p>Schedule unavailable</p>':row.teams.map((t,i)=>`<div><strong>${esc(teamName(deal.parties[i]))}</strong><b>${signed(t.delta)} pts</b></div>${t.incoming.map(p=>`<p>${esc(p.name)} <span>${esc(p.opponent)}${p.risk?' · Availability estimate':''}</span></p>`).join('')}`).join('')}</section>`).join(''):'<p>Future weeks unavailable</p>';
    }catch{if(section.isConnected&&revision===at){delete section.dataset.loaded;host.innerHTML='<p role="status">Outlook unavailable. Reopen to retry.</p>';}}
  },true);

  root.addEventListener("change", event => {
    const destination=event.target.closest('[data-td-destination]');
    if(destination){remember();const origins=connection.capture(destination.closest('.td-selected-player'));state.destinations[destination.dataset.tdDestination]=destination.value;destination.setAttribute('aria-invalid',String(!destination.value));update();connection.play(origins,verdictHost);return;}
    const box = event.target.closest("[data-td-pick]");
    if (box) {
      const set = state.sends[Number(box.dataset.tdPick)];
      if (box.checked && tradePlayerCount(state.sends) >= MAX_TRADE_PLAYERS) {
        box.checked = false;
        root.querySelector("[data-td-limit]")?.classList.add("is-full");
        return;
      }
      const origins=connection.capture(box.checked?box.closest('.td-player'):root.querySelector(`[data-td-selected="${box.dataset.tdPick}"] [data-trade-player="${CSS.escape(box.value)}"]`));
      remember();const top=box.getBoundingClientRect().top;
      if (box.checked) set.add(box.value); else set.delete(box.value);
      box.closest(".td-player")?.classList.toggle("is-picked", box.checked);
      syncSelectionUi();
      update();
      window.scrollBy({top:box.getBoundingClientRect().top-top,behavior:'instant'});
      connection.play(origins,box.checked?root.querySelector(`[data-td-selected="${box.dataset.tdPick}"]`):box.closest('.td-player'));
      return;
    }
    if (event.target.matches("[data-td-member]")) {
      const index = Number(event.target.dataset.tdMember);
      state.memberIds[index] = event.target.value;
      state.sends[index + 1] = new Set();
      onPartnerChange?.({memberIndex:index});
    }
  });

  root.addEventListener("input", event => {
    const filter = event.target.closest("[data-td-filter]");
    if (!filter) return;
    state.filters ||= {}; state.filters[filter.dataset.tdFilter] = filter.value;
    const term = filter.value.trim().toLowerCase();
    const list = filter.closest(".td-side")?.querySelector(".td-list");
    list?.querySelectorAll("[data-td-player-row]").forEach(row => {
      row.hidden = Boolean(term) && !String(row.dataset.search || "").includes(term);
    });
  });

  for(const section of root.querySelectorAll('[data-td-roster]')) section.addEventListener('toggle',event=>{state.rosterOpen||={};state.rosterOpen[event.currentTarget.dataset.tdRoster]=event.currentTarget.open;});

  root.addEventListener("click", async event => {
    if(event.target.closest('[data-td-counter-route]')){root.querySelector('[data-td-add-member]')?.click();return;}
    if(event.target.closest('[data-td-import]')){stopImport();stopImport=openTradeOfferImport({team,teams,pool,maxPlayers:MAX_TRADE_PLAYERS,onImport:deal=>{if(stopped)return;remember();applyTradeDeal(state,deal);state.editing=false;state.counterAfterImport=true;onPartnerChange?.({imported:true});}});return;}
    if(event.target.closest('[data-td-counter-edit]')){const builder=root.querySelector('.td-builder');if(builder){builder.open=true;builder.querySelector('summary')?.focus({preventScroll:true});builder.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.dataset.uiMotion==='off'?'instant':'smooth'})}return;}
    if(event.target.closest('[data-td-review]')){const heading=verdictHost.querySelector('h2');verdictHost.scrollIntoView({block:'start',behavior:'instant'});if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}return;}
    if(event.target.closest('[data-td-undo]')){connection.cancel();if(restoreTradeEdit(partiesOf(),state,undo)){undo=null;syncSelectionUi();update();root.querySelector('.td-builder>summary')?.focus({preventScroll:true})}return;}
    const replace=event.target.closest('[data-td-replace-pick]');
    if(replace){const side=Number(replace.dataset.tdReplacePick),id=replace.dataset.playerId,fromTicket=verdictHost.contains(replace);
      stopReplacement=openTradeReplacement(replace,{root,pool,team:partiesOf()[side],selected:state.sends.flatMap(ids=>[...ids]),onSelect:next=>{
        if(stopped||!root.isConnected)return null;
        const before=tradeEditSnapshot(partiesOf(),state),y=scrollY;
        if(!replaceTradePlayer(partiesOf(),state,side,id,next))return null;undo=before;syncSelectionUi();update();window.scrollTo({top:y,behavior:'instant'});
        return (fromTicket?verdictHost:root.querySelector(`[data-td-selected="${side}"]`)).querySelector(`[data-td-replace-pick="${side}"][data-player-id="${CSS.escape(next)}"]`);
      }});return;
    }
    const counterButton=event.target.closest('[data-td-find-counter]');
    if(counterButton&&currentDeal){if(counterButton.disabled)return;const at=revision,deal=currentDeal,intent=deal.result.fairness<90?'fair':'improve',label=counterButton.textContent;counterButton.disabled=true;counterButton.setAttribute('aria-busy','true');counterButton.textContent='Finding counters…';await new Promise(resolve=>setTimeout(resolve,0));if(!root.isConnected||at!==revision)return;
      try{const plan=await planTradeCounteroffers(deal,pool,{lockedIds,intent,receivePositions,excludedSendIds,active:()=>!stopped&&root.isConnected&&at===revision});if(plan.kind==='cancelled'||!root.isConnected||at!==revision)return;counters=plan.candidates;root.querySelector('[data-td-counter-results]').innerHTML=counterofferMarkup(counters,pool,deal.parties,{intent,plan});}
      catch{root.querySelector('[data-td-counter-results]').innerHTML='<p role="status">Counteroffers could not be checked. Try again.</p>'}
      finally{if(root.isConnected&&at===revision){counterButton.disabled=false;counterButton.removeAttribute('aria-busy');counterButton.textContent=label;}}return;}
    const useCounter=event.target.closest('[data-td-use-counter]');
    if(useCounter){const counter=counters[Number(useCounter.dataset.tdUseCounter)];if(counter){connection.cancel();remember();const filters=state.filters;applyTradeDeal(state,counter);state.filters=filters;syncSelectionUi();update();verdictHost.querySelector('[data-td-undo]')?.focus({preventScroll:true});}return;}
    const removePick = event.target.closest("[data-td-remove-pick]");
    if (removePick) {
      const side = Number(removePick.dataset.tdRemovePick), id = String(removePick.dataset.playerId);
      const origins=connection.capture(removePick.closest('.td-selected-player'));
      remember();state.sends[side]?.delete(id);
      root.querySelectorAll(`[data-td-pick="${side}"]`).forEach(box => {
        if (String(box.value) !== id) return;
        box.checked = false;
        box.closest(".td-player")?.classList.remove("is-picked");
      });
      syncSelectionUi();
      update();
      const box=root.querySelector(`[data-td-pick="${side}"][value="${CSS.escape(id)}"]`);
      (box?.getClientRects().length?box:root.querySelector(`[data-td-roster="${side}"] > summary`))?.focus({preventScroll:true});connection.play(origins,box?.closest('.td-player'));
      return;
    }
    if (event.target.closest("[data-td-add-member]")) {
      const used = new Set([String(team.id), ...state.memberIds.map(String)]);
      const next = teams.find(item => !used.has(String(item.id)));
      if (next && used.size<8) { state.memberIds.push(next.id); state.sends.push(new Set()); onPartnerChange?.({memberIndex:state.memberIds.length-1}); }
      return;
    }
    const remove = event.target.closest("[data-td-remove-member]");
    if (remove) {
      const index = Number(remove.dataset.tdRemoveMember);
      state.memberIds.splice(index, 1); state.sends.splice(index + 1, 1); state.filters={};state.rosterOpen={};onPartnerChange?.({memberIndex:Math.max(0,index-1)});
      return;
    }
    if (!event.target.closest("[data-td-clear]")) return;
    connection.cancel();
    remember();state.sends.forEach(set => set.clear());
    root.querySelectorAll("[data-td-pick]").forEach(box => {
      box.checked = false;
      box.closest(".td-player")?.classList.remove("is-picked");
    });
    syncSelectionUi();
    update();
  });

  syncSelectionUi();
  for(const input of root.querySelectorAll("[data-td-filter]")) input.dispatchEvent(new Event("input",{bubbles:true}));
  update();
  if(state.counterAfterImport){delete state.counterAfterImport;queueMicrotask(()=>{if(!stopped&&root.isConnected){const heading=verdictHost.querySelector('h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}root.querySelector('[data-td-find-counter]')?.click()}});}
  return ()=>{stopped=true;stopImport();stopReplacement();connection.stop();routingBoard.stop()};
}
