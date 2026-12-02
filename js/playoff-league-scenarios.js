import {conditionedRace} from './playoff-race-model.js';

// League-wide labels come from the same proofs as the selected-team simulator,
// never from rounded odds. A tie that keeps a path open is not called must-win.
export function leagueScenarioFacts(race,row){
 if(!race.complete||row.status==='unverified')return {kind:'unverified',label:'Schedule check needed',canClinch:false,atRisk:false};
 if(row.status==='clinched')return {kind:'clinched',label:'Playoff berth clinched',canClinch:false,atRisk:false};
 if(row.status==='eliminated')return {kind:'eliminated',label:'Eliminated',canClinch:false,atRisk:false};
 if(!row.remaining)return {kind:'tiebreak',label:'Final points tiebreak unresolved',canClinch:false,atRisk:false};
 const game=race.firstGames.findIndex(g=>g.a===row.index||g.b===row.index);
 let winIn=false,lossOut=false,tieOut=false;
 if(game>=0){const ownA=race.firstGames[game].a===row.index;
  winIn=conditionedRace(race,row.index,{[game]:ownA?0:1}).clinched;
  lossOut=conditionedRace(race,row.index,{[game]:ownA?1:0}).eliminated;
  tieOut=conditionedRace(race,row.index,{[game]:2}).eliminated;
 }
 const canClinch=!!row.canClinchThisWeek||!!row.clinch?.length,atRisk=!!row.canEliminateThisWeek||!!row.elimination?.length;
 if(winIn&&lossOut)return {kind:'win-in-out',label:'Win and in · loss and out',canClinch:true,atRisk:true};
 if(winIn)return {kind:'win-in',label:'Win and in',canClinch:true,atRisk};
 if(lossOut)return {kind:'risk',label:tieOut?'Must win to stay alive':'A loss eliminates them',canClinch,atRisk:true};
 if(canClinch)return {kind:'clinch',label:'Can clinch with help',canClinch:true,atRisk};
 if(atRisk)return {kind:'risk',label:'Elimination watch',canClinch:false,atRisk:true};
 const target=row.paths?.find(p=>p.guaranteed)?.wins;
 return {kind:'alive',label:target!=null?`${target} more win${target===1?' locks':'s lock'} a berth`:'Still alive · wins and points matter',canClinch:false,atRisk:false};
}
export function leagueScenarioCounts(entries){
 return entries.reduce((out,{facts})=>{out.total++;out.clinched+=Number(facts.kind==='clinched');out.eliminated+=Number(facts.kind==='eliminated');out.canClinch+=Number(facts.canClinch);out.atRisk+=Number(facts.atRisk);return out},{total:0,clinched:0,eliminated:0,canClinch:0,atRisk:0});
}
