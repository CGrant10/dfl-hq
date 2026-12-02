import {defineConfig} from 'vite';
export default defineConfig({publicDir:false,build:{lib:{entry:'js/playoff-race-worker-source.js',formats:['iife'],name:'DFLPlayoffRace',fileName:()=>'playoff-race.js'},outDir:'js/workers',emptyOutDir:false,sourcemap:true,minify:'oxc'}});
