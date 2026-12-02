import {describe,it,expect} from 'vitest';
import {leagueScenarioFacts,leagueScenarioCounts} from './playoff-league-scenarios.js';
import {buildPlayoffRace} from './playoff-race-model.js';
import {leagueScenarioBoard,playoffRaceMarkup} from './playoff-race-ui.js';
const factsFixture=()=>({complete:true,firstGames:[{a:0,b:1}],prefixes:[{n:100,make:[100,0]},{n:100,make:[0,100]},{n:0,make:[0,0]}],proofs:[{clinch:[true,false,false],out:[false,true,false]}]});
const row={index:0,status:'alive',remaining:1,clinch:[],elimination:[],paths:[],playoffOdds:.9999};
describe('everyone’s playoff scenarios',()=>{
 it('distinguishes win-and-in from a rounded high probability',()=>{const race=factsFixture();expect(leagueScenarioFacts(race,row)).toMatchObject({kind:'win-in-out',canClinch:true,atRisk:true});race.proofs[0].clinch=[false,false,false];race.proofs[0].out=[false,false,false];expect(leagueScenarioFacts(race,row).kind).toBe('alive')});
 it('does not call a loss-eliminates team must-win when a tie can keep them alive',()=>{const race=factsFixture();race.proofs[0].clinch=[false,false,false];expect(leagueScenarioFacts(race,row).label).toBe('A loss eliminates them');race.proofs[0].out[2]=true;expect(leagueScenarioFacts(race,row).label).toBe('Must win to stay alive')});
 it('keeps locked, eliminated and unverified states separate',()=>{const race=factsFixture();expect(leagueScenarioFacts(race,{...row,status:'clinched'}).kind).toBe('clinched');expect(leagueScenarioFacts(race,{...row,status:'eliminated'}).kind).toBe('eliminated');race.complete=false;expect(leagueScenarioFacts(race,row)).toMatchObject({kind:'unverified',canClinch:false,atRisk:false})});
 it('counts overlapping clinch and elimination watches without counting locked teams twice',()=>{const entries=['clinched','eliminated','alive'].map(status=>({facts:leagueScenarioFacts(factsFixture(),{...row,status})}));expect(leagueScenarioCounts(entries)).toEqual({total:3,clinched:1,eliminated:1,canClinch:1,atRisk:1})});
});
const renderedFixture=()=>{
 const input={season:2026,completed:13,week:14,complete:true,rules:{berths:2,weeks:14},teams:Array.from({length:4},(_,i)=>({id:String(i),sleeperUserId:'u'+i,name:i===0?'Team <script>bad</script>':'Team '+i,wins:i<2?7:6,losses:i<2?6:7,ties:0,points:1200-i*10,mean:110})),games:[{id:'a',week:14,a:0,b:2,meanA:110,meanB:110},{id:'b',week:14,a:1,b:3,meanA:110,meanB:110}]};
 return buildPlayoffRace(input,{runs:100});
};
it('renders every team’s compact summary and keeps exact conditions inside native disclosures',()=>{const race=renderedFixture(),html=leagueScenarioBoard(race,{owner:'u0',expanded:['u1']});expect((html.match(/data-race-league-row=/g)||[])).toHaveLength(4);expect(html).toContain('data-race-league-row="u1" open');expect(html).not.toContain('<script>bad</script>');expect(html).toContain('Team &lt;script&gt;bad&lt;/script&gt;');expect((html.match(/data-race-simulate-owner=/g)||[])).toHaveLength(4)});
it('defaults scenarios to everyone while preserving a returning team simulator and its picks',()=>{const race=renderedFixture(),html=playoffRaceMarkup(race,{owner:'u0',tab:'scenarios'});expect(html).toContain('data-race-scope="league" aria-pressed="true"');expect(html).toContain('data-race-team-view hidden');const back=playoffRaceMarkup(race,{owner:'u1',tab:'scenarios',scenarioScope:'team',picks:{0:1}});expect(back).toContain('data-race-scope="team" aria-pressed="true"');expect(back).toContain('data-race-pick="0" data-result="1" aria-pressed="true"')});
