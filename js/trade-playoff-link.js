export function playoffOfferUrl(teamId,offer){
 const q=new URLSearchParams({team:String(teamId),partner:String(offer.partnerId||offer.other?.id||offer.teamB?.id||''),send:(offer.sendA||[]).join(','),receive:(offer.sendB||[]).join(',')});
 return '#/trade?'+q;
}
export function readPlayoffOffer(params,teams,teamId){
 const mine=teams.find(t=>String(t.id)===String(teamId)),partner=teams.find(t=>String(t.id)===params.get('partner'));
 const send=(params.get('send')||'').split(',').filter(Boolean),receive=(params.get('receive')||'').split(',').filter(Boolean);
 if(!mine||!partner||mine===partner||!send.length||!receive.length||send.length+receive.length>16||new Set(send).size!==send.length||new Set(receive).size!==receive.length||!send.every(id=>mine.playerIds.map(String).includes(id))||!receive.every(id=>partner.playerIds.map(String).includes(id)))return null;
 return {memberIds:[partner.id],sends:[new Set(send),new Set(receive)]};
}
