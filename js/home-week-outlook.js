import { defenseDifficulty, matchupNote, startSitAdvice } from "./weekly-outlook.js";
import {fantasySeasonPhase} from './fantasy-season-phase.js';

const POSITIONS = ["QB", "RB", "WR", "TE", "K", "DEF"];
const num = value => value == null || value === "" ? null : Number.isFinite(Number(value)) ? Number(value) : null;
const id = value => value == null ? "" : String(value);
const teamName = team => team?.team_name || team?.ownerName || `Team ${team?.roster_id || team?.id || ""}`;

function ownerMap(teams = []) {
  const owners = new Map();
  for (const team of teams) for (const playerId of team.playerIds || []) {
    owners.set(id(playerId), { id: id(team.id ?? team.roster_id), name: teamName(team), sleeperUserId: id(team.sleeper_user_id) });
  }
  return owners;
}

function playerView(player, owners, defense) {
  const owner = owners.get(id(player.id));
  return {
    id: id(player.id), name: player.name || id(player.id), position: player.position || "",
    nflTeam: player.team || "", opponent: player.opponent || "", points: num(player.points),
    injuryStatus: player.injuryStatus || null, ownerName: owner?.name || "Free agent",
    ownerId: owner?.id || null, matchup: matchupNote(player, defense),
    recentAverage:player.recentAverage,recentGames:player.recentGames,kickoff:player.kickoff,isRisky:player.isRisky,hasGame: player.hasGame, gameStatus: player.gameStatus || "", complete: Boolean(player.complete),
    scoreSource: player.scoreSource === "actual" ? "actual" : "projected",
  };
}

/** One shared Home forecast derived from the exact pool used by Start/Sit. */
export function buildHomeWeekOutlook({ analysis, weekly, fixtures = [], stakes = null, meSleeperId = null } = {}) {
  if (analysis?.state !== "ready" || !weekly?.pool?.size || !weekly?.week) return null;
  if(fantasySeasonPhase(weekly.week).round)stakes=null;
  const owners = ownerMap(analysis.teams || []);
  const defense = defenseDifficulty(weekly.pool);
  const leaders = Object.fromEntries(POSITIONS.map(position => [position, [...weekly.pool.values()]
    .filter(player => player.position === position && player.hasGame && !player.isOut && num(player.points) != null)
    .sort((a, b) => num(b.points) - num(a.points) || String(a.name).localeCompare(String(b.name)))
    .slice(0, 3).map(player => playerView(player, owners, defense))]));

  const gameOfWeek = stakes?.gameOfWeek;
  const predictions = fixtures.map(fixture => {
    const a = fixture?.a, b = fixture?.b;
    const aPoints = num(a?.projection), bPoints = num(b?.projection);
    if (!a || !b || aPoints == null || bPoints == null) return null;
    const winner = aPoints >= bPoints ? a : b;
    const loser = winner === a ? b : a;
    const winnerPoints = winner === a ? aPoints : bPoints;
    const loserPoints = winner === a ? bPoints : aPoints;
    const margin = Math.abs(aPoints - bPoints);
    const stakeRows = [a, b].map(side => stakes?.rows?.find(row => id(row.sleeperUserId) === id(side.sleeper_user_id))).filter(Boolean);
    const sameGame = gameOfWeek && [gameOfWeek.a.sleeperUserId, gameOfWeek.b.sleeperUserId].every(uid =>
      [a.sleeper_user_id, b.sleeper_user_id].some(sideId => id(sideId) === id(uid)));
    const bubble = stakeRows.length === 2 && stakeRows.every(row => row.status === "alive"
      && Number(row.projection?.playoffOdds) >= .25 && Number(row.projection?.playoffOdds) <= .75);
    const desperate = stakeRows.find(row => row.status === "alive" && Number(row.projection?.playoffOdds) < .3);
    return {
      winner: { ...winner, projection: winnerPoints }, loser: { ...loser, projection: loserPoints }, margin,
      confidence: margin < 3 ? "TOSS-UP" : margin < 8 ? "LEAN" : margin < 15 ? "FAVORED" : "HEAVY FAVORITE",
      story: sameGame ? "GAME OF THE WEEK" : bubble ? "BUBBLE FIGHT" : desperate ? `${desperate.name.toUpperCase()} NEEDS IT` : null,
      isMine: [a.sleeper_user_id, b.sleeper_user_id].some(uid => id(uid) === id(meSleeperId)),
    };
  }).filter(Boolean).sort((a, b) => Number(b.isMine) - Number(a.isMine) || b.margin - a.margin);

  const mine = (analysis.teams || []).find(team => id(team.sleeper_user_id) === id(meSleeperId));
  let startSit = null;
  if (mine) {
    const advice = startSitAdvice({
      playerIds: mine.playerIds || [], starterIds: mine.starters || [], weekly: weekly.pool, defense,rosterPositions:analysis.league?.roster_positions,stale:!!weekly.stale,
    });
    startSit = {
      ...advice,teamName: teamName(mine), lineupIsSet: advice.lineupIsSet, pointsOnBench: advice.pointsOnBench,
      alarms: advice.alarms.map(alarm => ({ player: playerView(alarm.player, owners, defense), reason: alarm.reason })),
      /* Once either side has played, the lineup decision is locked. Keep
         completed scores visible in the leaders, but never recommend an
         impossible after-the-fact swap. */
      swaps: advice.swaps.filter(swap => swap.in.scoreSource !== "actual" && swap.out.scoreSource !== "actual").slice(0, 3).map(swap => ({
        start: playerView(swap.in, owners, defense), sit: playerView(swap.out, owners, defense),
        ...swap,gain: swap.gain, urgent: swap.urgent,
      })),
    };
  }
  return { season: weekly.season, week: weekly.week, predictions, leaders, startSit, stakes,leagueId:analysis.league?.sleeper_league_id??null };
}

export { POSITIONS as HOME_OUTLOOK_POSITIONS };
