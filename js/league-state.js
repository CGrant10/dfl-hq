import { db } from "./supabase.js";
import { loadNflState, sleeper } from "./sleeper.js";
import {appSeason,leagueCalendarDate} from './app-season.js';
import {fantasySeasonPhase,applyFantasySeasonPhase} from './fantasy-season-phase.js';

const TTL = 2 * 60 * 1000;
let cached = null;
let pending = null;
let metadata = null, metadataPending = null, epoch = 0;
const readMetadata=()=>{
 if(metadata&&Date.now()-metadata.at<TTL)return Promise.resolve(metadata);
 if(metadataPending)return metadataPending;
 const read=table=>Promise.resolve().then(()=>db().from(table).select(table==='sleeper_leagues'?'sleeper_league_id,season,status':'draft_id,season,status,start_time_ms').order('season',{ascending:false}).limit(1)).then(r=>r.error?undefined:r.data?.[0]||null,()=>undefined);
 const request=epoch;
 const promise=Promise.all([read('sleeper_leagues'),read('sleeper_drafts')]).then(([league,draft])=>{const next={league:league===undefined?metadata?.league||null:league,draft:draft===undefined?metadata?.draft||null:draft,at:Date.now()};if(request===epoch)metadata=next;return next}).finally(()=>{if(metadataPending===promise)metadataPending=null});metadataPending=promise;return promise;
};

export function deriveLeagueState({ nfl = {}, config = {}, league = null, draft = null, now = new Date() } = {}) {
  const season = Number(nfl.season) || now.getFullYear();
  const seasonContext=appSeason({nfl,league,draft,now});
  const currentWeek=seasonContext.currentWeek;
  const day=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',weekday:'short'}).format(now);
  const completedWeek=seasonContext.competitionActive?Math.max(0,currentWeek-1):seasonContext.resultSeason===season?17:0;
  /* The report is a receipt, not a one-day special. Once Sleeper advances,
     keep the last completed week on Home until the next one replaces it. */
  const reportWeek = completedWeek;
  const phase = !seasonContext.competitionActive ? 'inactive' : day === 'Tue' || day === 'Wed' ? 'preview' : day === 'Thu' ? 'opening' : day === 'Sun' || day === 'Mon' ? 'live' : 'preview';
  const syncedAt = config.last_synced_at || null;
  const syncAgeMs = syncedAt ? Math.max(0, now.getTime() - Date.parse(syncedAt)) : Infinity;
  return {
    season,
    currentWeek,
    seasonContext,
    fantasyPhase:fantasySeasonPhase(currentWeek),
    completedWeek,
    rankingsWeek: completedWeek,
    reportWeek,
    phase,
    syncedAt,
    syncNote: config.last_sync_note || "",
    syncFresh: syncAgeMs <= 6 * 60 * 60 * 1000,
    syncAgeMs,
    source: "Sleeper",
  };
}

export async function loadLeagueState({ force = false, now = new Date() } = {}) {
  if (!force && cached && Date.now() - cached.fetchedAt < TTL && cached.day===leagueCalendarDate(now)) {applyFantasySeasonPhase(cached.value);return cached.value;}
  if (pending) return pending;
  const request=epoch;
  const promise = Promise.all([
    loadNflState(force?{maxAgeMs:0}:{}).catch(() => ({ data: null, fetchedAt: 0, stale: true })),
    Promise.resolve().then(()=>db().from("sleeper_config")
      .select("last_synced_at,last_sync_note,last_auto_checked_at,last_auto_error")
      .eq("id", 1).maybeSingle()).catch(() => ({ data: null })),
    readMetadata(),
  ]).then(async ([nfl, config, facts]) => {
    let draft=facts?.draft;
    const type=nfl?.data?.season_type;
    if(draft?.draft_id&&Number(draft.season)>=Number(nfl?.data?.season)&&type&&type!=='regular'){
      try{const current=await sleeper.draft(draft.draft_id);if(current&&String(current.draft_id)===String(draft.draft_id)&&Number(current.season)===Number(draft.season))draft={...draft,...current,start_time_ms:current.start_time}}catch{/* Retain the last synced draft, without inventing a start time. */}
    }
    if(!nfl?.data&&cached){const value={...cached.value,calendarStale:true};if(request===epoch)applyFantasySeasonPhase(value);return value;}
    const value = deriveLeagueState({ nfl: nfl?.data || {}, config: config?.data || {},league:facts?.league,draft,now });
    value.calendarStale=!!nfl?.stale;
    if(request!==epoch)return value;
    applyFantasySeasonPhase(value);
    cached = { value, fetchedAt: Date.now(), day:leagueCalendarDate(now) };
    return value;
  }).finally(() => { if(pending===promise)pending = null; });
  pending=promise;return promise;
}

export function clearLeagueStateCache() {
  epoch++;
  metadata = null;metadataPending = null;
  // Keep the last verified calendar for a transient source failure.
  if(cached)cached.fetchedAt=0;
  pending = null;
}

globalThis.addEventListener?.("dfl:quick-sync-complete", clearLeagueStateCache);
