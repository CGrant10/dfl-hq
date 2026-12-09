import {tradePerspective} from './trade-routing.js';

const finite=value=>(typeof value==='number'||typeof value==='string'&&value.trim()!=='')&&Number.isFinite(Number(value))?Number(value):null;

// The visible offer follows the selected scoring window, never a missing
// estimate converted to zero. Multi-team offers use the first team's view.
export function tradeOfferImpact(offer={}){
 const perspective=tradePerspective(offer);
 return {lineup:finite(Array.isArray(offer.windowDeltas)?offer.windowDeltas[0]:perspective.weeklyDeltaA),depth:finite(perspective.depthDeltaA)};
}
