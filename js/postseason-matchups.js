// A saved regular-season fixture is not a playoff pairing. Read the real
// weekly roster groups; never carry a discussion thread onto a different game.
export function reconcilePostseasonMatchups(data,rows,rosters){
 if(!Array.isArray(rows)||!rows.length||!Array.isArray(rosters)||!rosters.length)throw Error('Playoff matchups unavailable.');
 const owners=new Map(rosters.map(r=>[String(r.roster_id),r.owner_id])),groups=new Map(),seen=new Set();
 for(const row of rows){
  if(row.matchup_id==null)continue;const roster=String(row.roster_id);
  if(!Number.isInteger(Number(row.matchup_id))||Number(row.matchup_id)<0)throw Error('Playoff matchup identity is unavailable.');
  if(seen.has(roster)||!owners.has(roster))throw Error('Playoff matchups are incomplete.');seen.add(roster);
  const key=String(row.matchup_id);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);
 }
 if(!groups.size||[...groups.values()].some(pair=>pair.length!==2))throw Error('Playoff matchups are incomplete.');
 const safeThreads=new Set(),games=[...groups].sort((a,b)=>Number(a[0])-Number(b[0])).map(([key,pair])=>{
  const old=data.games?.find(g=>String(g.matchup_id)===key),same=old&&[old.roster1,old.roster2].map(String).every(id=>pair.some(r=>String(r.roster_id)===id));
  if(same)safeThreads.add(key);
  const [a,b]=pair,points=r=>r.custom_points??r.points??null;
  return {...(same?old:{}),matchup_id:Number(key),roster1:a.roster_id,roster2:b.roster_id,user1:owners.get(String(a.roster_id)),user2:owners.get(String(b.roster_id)),score1:points(a),score2:points(b)};
 });
 return {...data,games,threads:(data.threads||[]).filter(t=>safeThreads.has(String(t.matchup_id))),liveRosters:rosters,matchupsVerified:true};
}
