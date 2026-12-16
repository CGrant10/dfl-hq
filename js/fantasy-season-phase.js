// DFL's fantasy calendar. NFL Week 18 is outside the title tournament.
export function fantasySeasonPhase(value){
 const week=Number(value),valid=Number.isInteger(week)&&week>=1&&week<=18;
 if(!valid)return {key:'unknown',week:null,playoffs:false,championship:false,label:'Fantasy football',roundLabel:'',round:null};
 if(week<15)return {key:'regular',week,playoffs:false,championship:false,label:'Regular season',roundLabel:`Week ${week}`,round:null};
 if(week>17)return {key:'complete',week,playoffs:false,championship:false,label:'Season complete',roundLabel:'Final results',round:3};
 return {key:week===17?'championship':'playoffs',week,playoffs:true,championship:week===17,label:week===17?'Championship Week':'Fantasy Playoffs',roundLabel:week===15?'Round 1':week===16?'Semifinals':'Championship',round:week-14};
}
export function applyFantasySeasonPhase(state,root=globalThis.document){
 if(!root?.documentElement)return;
 const context=state?.seasonContext,phase=fantasySeasonPhase(state?.currentWeek);
 if(context){root.documentElement.dataset.seasonStage=context.key;root.documentElement.dataset.seasonLabel=context.label;root.documentElement.dataset.seasonYear=String((context.key==='results'?context.resultSeason:context.decisionSeason)||'');}
 root.documentElement.dataset.fantasyPhase=phase.key;
 root.documentElement.dataset.fantasyWeek=String(phase.week||'');
 const label=root.querySelector('#more a[href="#/stakes"] .qn-label');
 if(label)label.textContent=context&&!context.competitionActive?(context.resultSeason?'Season results':'Playoff Race'):phase.playoffs?'Playoffs':phase.key==='complete'?'Season results':'Playoff Race';
}
