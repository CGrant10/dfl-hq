import {it,expect} from 'vitest';
import {playoffOfferUrl,readPlayoffOffer} from './trade-playoff-link.js';
const teams=[{id:'1',playerIds:['a','b']},{id:'2',playerIds:['c','d']}];
it('carries the entire recommended package into the current trade editor',()=>{const href=playoffOfferUrl('1',{other:teams[1],sendA:['a','b'],sendB:['c']});const offer=readPlayoffOffer(new URLSearchParams(href.split('?')[1]),teams,'1');expect(offer.memberIds).toEqual(['2']);expect([...offer.sends[0]]).toEqual(['a','b']);expect([...offer.sends[1]]).toEqual(['c'])});
it('rejects a stale, duplicate or self-trade package',()=>{for(const query of ['partner=2&send=x&receive=c','partner=2&send=a,a&receive=c','partner=1&send=a&receive=b'])expect(readPlayoffOffer(new URLSearchParams(query),teams,'1')).toBeNull()});
