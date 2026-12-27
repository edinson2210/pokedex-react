import {readGlb} from './scripts/models/glb.mjs';import {partsOf,measure} from './scripts/paint/paint.mjs'
for (const f of process.argv.slice(2)){const d=await readGlb('.playwright-mcp/paint/src/'+f+'.glb');const ps=partsOf(d);measure(ps);console.log('##',f)
for(const p of ps){const b=['x','y','z'].map(k=>[Math.min(...p.at.map(v=>v[k])),Math.max(...p.at.map(v=>v[k]))].map(v=>+v.toFixed(2)).join('..'));console.log(p.node.replace(/^(CusAnimVis_)?pm\d+_\d+_\d+_/,''),p.material,b.join(' '))}}
