import {buildPlayoffRace} from './playoff-race-model.js';
self.onmessage=({data})=>{try{self.postMessage({id:data.id,race:buildPlayoffRace(data.input,data.options)})}catch(error){self.postMessage({id:data.id,error:error.message||'Race unavailable'})}};
