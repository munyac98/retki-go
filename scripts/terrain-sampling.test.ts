import assert from 'node:assert/strict';
import {enrichElevationFromTerrain} from '../web/mapper/visuals/terrain-sampling';
import type {TerrainMap} from '../web/mapper/visuals/types';

const originalWindow=globalThis.window;
(globalThis as any).window={setTimeout,clearTimeout};
try {
  for (const mode of ['flat','3d','cancel','changed-to-3d','loaded'] as const) {
    let terrain:ReturnType<TerrainMap['getTerrain']>=mode==='3d'?{source:'retki-terrain-dem',exaggeration:1}:null;
    const changes:unknown[]=[], source=new Set<string>();
    const request=new AbortController();
    const map:TerrainMap={
      getSource:id=>source.has(id),addSource:id=>source.add(id),getTerrain:()=>terrain,
      setTerrain:next=>{changes.push(next);terrain=next;},
      queryTerrainElevation:(_point,options)=>{
        assert.equal(options.exaggerated,false);
        if(mode==='cancel'){request.abort();return null;}
        if(mode==='changed-to-3d')terrain={source:'retki-terrain-dem',exaggeration:1};
        return 125;
      },
    };
    const points=mode==='loaded'?[[24,60,100],[24.01,60.01,120]] as const:[[24,60],[24.01,60.01]] as const;
    const result=await enrichElevationFromTerrain(map,points,{signal:request.signal});
    if(mode==='cancel')assert.equal(result,null);
    else assert.ok(result?.points.every(point=>Number.isFinite(point.elevation)));
    if(mode==='flat'||mode==='cancel'){
      assert.deepEqual(changes,[{source:'retki-terrain-dem',exaggeration:0},null],'Temporary elevation sampling must leave the flat map flat');
      assert.equal(terrain,null);
    }
    if(mode==='3d'||mode==='loaded')assert.equal(changes.length,0,'Do not change explicit 3D or enable terrain for existing heights');
    if(mode==='changed-to-3d')assert.equal(terrain?.exaggeration,1,'A concurrent 3D selection must survive sampling cleanup');
  }
} finally {globalThis.window=originalWindow;}
console.log('PASS: elevation recovery samples flat terrain and releases it on success/cancellation without overriding explicit 3D.');
