import {describe,it,expect} from 'vitest';
import {renderBroadcastBrief} from './broadcast-brief.js';
describe('wide broadcast previews',()=>{
 it('draws only sourced, nonnegative football score proportions and keeps projected or missing scores uncharted',()=>{
  const item={kind:'league-story',temporal:'final',sides:[{name:'A',score:75},{name:'B',score:25}]};
  expect(renderBroadcastBrief(item)).toContain('--bx-score-share:75.0%');expect(renderBroadcastBrief(item)).toContain('--bx-score-share:25.0%');
  for(const changed of [{...item,temporal:'upcoming'},{...item,kind:'golf'},{...item,sides:[item.sides[0],{name:'B',score:null}]}])expect(renderBroadcastBrief(changed)).not.toContain('bx-brief-score-chart');
 });
 it('retains golf scores and the confirmed live/final state in the compact view',()=>{
  const html=renderBroadcastBrief({kind:'golf',treatment:'scoreboard',temporal:'live',headline:'DFL Golf',kicker:'League outing',sides:[{name:'North',score:4},{name:'South',score:0}],href:'#/golf'});
  expect(html).toContain('<b>4</b>');expect(html).toContain('<b>0</b>');expect(html).toContain('· live');expect(html).toContain('Open golf day');
 });
 it('retains the complete award name and house art while removing repeated filler copy',()=>{
  const html=renderBroadcastBrief({treatment:'champion',headline:'The Bastards of the Very Long Championship Team Name',image:'https://example.invalid/member-avatar.jpg',subtitle:'A long repeated description'});
  expect(html).toContain('The Bastards of the Very Long Championship Team Name');expect(html).toContain('assets/broadcast-champion-ink.webp');expect(html).not.toContain('member-avatar');expect(html).not.toContain('A long repeated description');expect(html).not.toContain('Talk your shit');
 });
 it('keeps all three trade routes and player names accessible behind compact lead-player previews',()=>{
  const html=renderBroadcastBrief({kind:'trade',href:'#/trade?tx=exact',tradeStory:{packages:[{teamName:'Bayou & Co',players:[{id:'1',name:'Amon-Ra St. Brown'},{id:'2',name:'Travis Kelce'}]},{teamName:'Klutch',players:[{id:'3',name:'Derrick Henry'}]},{teamName:'Mayhem',players:[{id:'4',name:'Mike Evans'}]}]}});
  expect(html).toContain('href="#/trade?tx=exact"');expect(html.match(/class="bx-brief-package"/g)).toHaveLength(3);expect(html).toContain('Bayou &amp; Co sends Amon-Ra St. Brown, Travis Kelce');expect(html).toContain('Klutch sends Derrick Henry');expect(html).toContain('Mayhem sends Mike Evans');expect(html).toContain('<span>+1</span>');
 });
 it('shows the exact two scores once rather than repeating the winner figure',()=>{
  const html=renderBroadcastBrief({kind:'league-story',headline:'Keep the receipt.',figure:'131.22',sides:[{name:'North',score:'131.22'},{name:'South',score:'0.00'}]});
  expect(html.match(/131\.22/g)).toHaveLength(1);expect(html).toContain('<b>0.00</b>');expect(html).toContain('North');expect(html).toContain('South');
 });
 it('gives an archive metric a distinct heading rather than repeating its figure',()=>{
  const html=renderBroadcastBrief({kind:'record',storyKind:'blowout',headline:'108.38-point beating',figure:108.38,subtitle:'North 202.76 – 94.38 South',href:'#/history?season=2025'});
  expect(html.match(/108\.38/g)).toHaveLength(1);expect(html).toContain('Biggest winning margin');expect(html).toContain('North 202.76 – 94.38 South');expect(html).toContain('href="#/history?season=2025"');
 });
 it('labels only a known final football margin, including a real zero score',()=>{
  const item={kind:'league-story',temporal:'final',sides:[{name:'North',score:'0.26',up:true},{name:'South',score:'0.00'}],href:'#/clubhouse?week=7'};
  expect(renderBroadcastBrief(item)).toContain('<b>0.26</b> pt margin');
  for(const temporal of ['live','upcoming'])expect(renderBroadcastBrief({...item,temporal})).not.toContain('pt margin');
  for(const score of [null,undefined,'',NaN])expect(renderBroadcastBrief({...item,sides:[item.sides[0],{name:'South',score}]})).not.toContain('pt margin');
  expect(renderBroadcastBrief({...item,kind:'golf'})).not.toContain('pt margin');
 });
 it('keeps the sourced transaction balance and label beside the exact receipt action',()=>{
  const item={kind:'trade',figure:'78%',href:'#/trade?tx=exact',tradeStory:{balanceLabel:'group balance',packages:[{teamName:'North',players:[]},{teamName:'South',players:[]},{teamName:'West',players:[]}]}};
  const html=renderBroadcastBrief(item);
  expect(html).toContain('<b>78%</b><small>group balance</small>');expect(html).toContain('--bx-balance:78%');expect(html).toContain('href="#/trade?tx=exact"');
  expect(renderBroadcastBrief({...item,figure:null})).not.toContain('group balance');
 });
 it('uses the actual rivalry headline and accessible series rather than a generic heading',()=>{
  const html=renderBroadcastBrief({storyKind:'rivalry',headline:'The rematch',storyNames:['North','South'],storySeries:'7–5',href:'#/history'});
  expect(html).toContain('The rematch');expect(html).not.toContain('The rivalry');expect(html).toContain('aria-label="Series 7–5"');
 });
 it('makes a larger trade explicit and preserves every route in its accessible summary',()=>{
  const packages=['North','South','East','West'].map(teamName=>({teamName,players:[{name:teamName+' player'}]}));
  const html=renderBroadcastBrief({kind:'trade',tradeStory:{packages},href:'#/trade?tx=four'});
  expect(html).toContain('4-team trade');expect(html).toContain('West sends West player');expect(html.match(/class="bx-brief-package"/g)).toHaveLength(3);
 });

 it('matches routed incoming players to their actual roster in a reordered three-team receipt',()=>{
  const packages=[{rosterId:'1',teamName:'North',players:[{name:'A'}]},{rosterId:'2',teamName:'South',players:[{name:'B'}]},{rosterId:'3',teamName:'West',players:[{name:'C'}]}];
  const receivedPackages=[{rosterId:3,players:[{name:'A'}]},{rosterId:1,players:[{name:'B'},{name:'C'}]},{rosterId:2,players:[]}];
  const html=renderBroadcastBrief({kind:'trade',tradeStory:{packages,receivedPackages}});
  const rows=html.split('<div class="bx-brief-package">').slice(1);
  expect(rows).toHaveLength(3);
  for(const [i,[owner,player]] of [['North','B <span>+1</span>'],['South','Trade package'],['West','A']].entries()){
   expect(rows[i]).toContain(`${owner}</span> <em>gets</em></small>`);
   expect(rows[i]).toContain(`<strong>${player}</strong>`);
  }
  expect(html).toContain('North sends A. South sends B. West sends C');
  expect(html).toContain('North gets B, C. South gets no players. West gets A');
 });

 it('keeps a sending preview when incoming routes are partial or ambiguous',()=>{
  const packages=[{rosterId:'1',teamName:'North',players:[{name:'A'}]},{rosterId:'2',teamName:'South',players:[{name:'B'}]}];
  for(const receivedPackages of [null,[],[{rosterId:'1',players:[]}],[{rosterId:'1',players:[]},{rosterId:'1',players:[]}]]){
   const html=renderBroadcastBrief({kind:'trade',tradeStory:{packages,receivedPackages}});
   expect(html).toContain('North</span> <em>sends</em>');expect(html).toContain('<strong>A</strong>');expect(html).not.toContain('<em>gets</em>');
  }
 });

 it('does not fabricate a balance meter when the receipt has no usable percentage',()=>{
  const tradeStory={packages:[{teamName:'North',players:[]},{teamName:'South',players:[]}]};
  for(const figure of [null,undefined,'',NaN,'Not rated',120,-1])expect(renderBroadcastBrief({kind:'trade',tradeStory,figure})).not.toContain('class="bx-brief-balance-track"');
  expect(renderBroadcastBrief({kind:'trade',tradeStory,figure:0})).toContain('--bx-balance:0%');
 });

});

it('keeps the complete rendered story copy instead of silently slicing it',()=>{
 const body='A clear league announcement. '.repeat(8)+'Read this final sentence.';
 const html=renderBroadcastBrief({headline:'League business',body,href:'#/home?announcement=42'});
 expect(html).toContain(body);expect(html).toContain('href="#/home?announcement=42"');
});
it('opens a waiver scout player directly while preserving routed trade targets',()=>{
 const base={generator:'nextMove',scoutPlayer:{id:'123',name:'Target',position:'WR'},headline:'Upgrade radar',href:'#/analyzer?owner=me'};
 expect(renderBroadcastBrief({...base,scoutAction:'player'})).toContain('data-player-card="123"');
 expect(renderBroadcastBrief({...base,scoutAction:'trade',href:'#/trade?target=123'})).toContain('href="#/trade?target=123"');
 expect(renderBroadcastBrief({...base,scoutAction:'trade'})).not.toContain('data-player-card="123"');
});

it('keeps winning and losing streak facts distinct and gives the figure a real unit',()=>{
 const base={kind:'fact',storyKind:'streak',figure:6,subtitle:'2025',storyPreview:'North · 2025 Weeks 1–6',href:'#/facts?fact=skid'};
 const loss=renderBroadcastBrief({...base,storyFactId:'skid',headline:'Sat through six losses.'});
 expect(loss).toContain('Longest losing streak');expect(loss).not.toContain('Longest winning streak');expect(loss).toContain('<small>games</small>');expect(loss).toContain('North · 2025 Weeks 1–6');
 expect(renderBroadcastBrief({...base,storyFactId:'streak'})).toContain('Longest winning streak');
});
it('uses an explicit fact title rather than repeating its number in a sentence and a figure',()=>{
 const html=renderBroadcastBrief({kind:'fact',storyKind:'low',storyFactId:'low',figure:'51.68',headline:'The lowest score anybody has survived is 51.68.',storyPreview:'North · 2023 Week 4',href:'#/facts?fact=low'});
 expect(html.match(/51\.68/g)).toHaveLength(1);expect(html).toContain('Lowest team score');expect(html).toContain('<small>fantasy points</small>');expect(html).toContain('North · 2023 Week 4');expect(html).toContain('href="#/facts?fact=low"');
});
it('retains the live state when the old source kicker already said live',()=>{
 const html=renderBroadcastBrief({kind:'golf',treatment:'scoreboard',temporal:'live',kicker:'Round 2 · Live',sides:[{name:'North',score:4},{name:'South',score:0}],href:'#/golf'});
 expect(html).toContain('Golf score');expect(html).toContain('· live');
});
it('places a personal best beside its team and year without repeating the figure',()=>{
 const html=renderBroadcastBrief({kind:'fact',storyKind:'high',storyFactId:'owner-high-5',storyNames:['North & West'],storySeason:2024,subtitle:'2024',figure:153.5,headline:'North & West’s personal best is 153.50 points.'});
 expect(html.match(/153\.50/g)).toHaveLength(1);
 expect(html).toContain('Personal best');expect(html).toContain('North &amp; West');expect(html).toContain('2024');
});

it('keeps artwork illustrative across Home stories including photos supplied by the data feed',()=>{
 const player={id:'1',name:'One',nflTeam:'KC',position:'QB'};
 const image='https://example.invalid/photo.jpg';
 const stories=[{kind:'news',image},{kind:'season',figure:10},{kind:'record',figure:92},{storyKind:'rivalry'},
  {treatment:'champion',image},{treatment:'champion',variant:'chip'},{generator:'nextMove',scoutPlayer:player},
  {kind:'trade',tradeStory:{packages:[{players:[player]}]}},{treatment:'injuries',players:[player]},
  {sides:[{identity:{avatar_url:image},name:'A',score:100},{name:'B',score:80}]}];
 for(const story of stories){
  const html=renderBroadcastBrief(story);
  expect(html).toContain('broadcast-field.svg');
  for(const [,src] of html.matchAll(/<img [^>]*src="([^"]+)"/g))expect(src).toMatch(/^assets\/(broadcast-field\.svg|[\w-]+-ink\.webp)$/);
 }
});
