import {buildPlayoffRace,simulatePlayoffOutcomes} from './playoff-race-model.js';
self.onmessage=({data})=>{
 try{
  const race=data.type==='scenario'?simulatePlayoffOutcomes(data.input,data.options).simulation:buildPlayoffRace(data.input,data.options);
  const samples=data.type==='scenario'?race:race.simulation;
  self.postMessage({id:data.id,race},samples?[samples.orders.buffer,samples.codes.buffer,samples.wins.buffer,samples.ties.buffer]:[]);
 }catch(error){self.postMessage({id:data.id,error:error.message||'Race unavailable'})}
};
