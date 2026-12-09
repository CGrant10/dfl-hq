import {it,expect} from 'vitest';
import {tradeOfferImpact} from './trade-offer-impact.js';

it('uses the selected window for lineup impact while retaining actual roster depth',()=>{
 expect(tradeOfferImpact({weeklyDeltaA:4.5,windowDeltas:[1.2,2],depthDeltaA:-.8})).toEqual({lineup:1.2,depth:-.8});
});
it('does not turn unavailable estimates into a zero or replace a missing selected window with ROS',()=>{
 expect(tradeOfferImpact({weeklyDeltaA:3,windowDeltas:[null],depthDeltaA:''})).toEqual({lineup:null,depth:null});
 expect(tradeOfferImpact({})).toEqual({lineup:null,depth:null});
 expect(tradeOfferImpact({weeklyDeltaA:true,depthDeltaA:false})).toEqual({lineup:null,depth:null});
 expect(tradeOfferImpact({weeklyDeltaA:0,depthDeltaA:0})).toEqual({lineup:0,depth:0});
});
it('takes the profile team perspective of a routed multi-team trade',()=>{
 expect(tradeOfferImpact({values:[50,50,50],weeklyDeltas:[-1,5,3],depthDeltas:[2,0,-3]})).toEqual({lineup:-1,depth:2});
});
