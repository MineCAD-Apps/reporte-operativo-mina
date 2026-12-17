import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseMineGeometry,cutToLocal,localToCut,localToCAD,planeDistance,intersectMine,dipAngle,nearestOnSegments,type MineGeometry} from './mine-section';
import {newProject,parseProject,stats,holesForViewer,csv} from './model';
export function fixture():MineGeometry{
  // Two triangles of an inclined vein wall z=x, extending in Y.
  return {schema:'minecad-section-context/1',zoneId:'zone',basis:'basis',revision:'2026-12-17',frame:{originCAD:[428800,2984000,1770],azimuth:90,stationOrigin:0},models:[{id:'vein',name:'Veta inclinada',category:'geologia',role:'veta',fingerprint:'sha',positions:[0,0,0,15,0,15,15,20,15,0,0,0,15,20,15,0,20,0]}],sections:[{id:'s1',station:10,azimuth:90,contour:[]},{id:'s2',station:15,azimuth:90,contour:[]}]};
}
test('plane intersection and apparent dip follow the orientation of the cut',()=>{
  const g=fixture(),s=g.sections[0],segments=intersectMine(g,s)[0].segments;assert.equal(segments.length,2);
  for(const [a,b] of segments)assert(Math.abs(dipAngle([a,b])-45)<1e-8);
  const rotated={...s,azimuth:120},cuts=intersectMine(g,rotated)[0].segments,expected=Math.atan(Math.cos(Math.PI/6))*180/Math.PI;
  for(const pair of cuts)assert(Math.abs(dipAngle(pair)-expected)<1e-8);
  assert.equal(intersectMine(g,{...s,station:30})[0].segments.length,0);
});
test('cut coordinates are reversible and lie on their exact plane at all azimuths',()=>{
  const g=fixture();for(const azimuth of [0,90,120,345]){const s={...g.sections[0],azimuth},p=cutToLocal(g,s,[7,8]),back=localToCut(g,s,p);assert(Math.hypot(back[0]-7,back[1]-8)<1e-10);assert(Math.abs(planeDistance(g,s,p))<1e-10);}
  assert.deepEqual(localToCAD(g,[5,10,3]),[428810,2983995,1773]);
});
test('dip measurements validate source, separation and actual geometry after import',()=>{
  const g=fixture();g.sections[0].dip={modelId:'vein',points:[[3,3],[10,10]]};assert.deepEqual(parseMineGeometry(g),g);
  assert.throws(()=>dipAngle([[1,1],[1.001,1]]),/1 cm/);
  assert.equal(dipAngle([[0,0],[0,5]]),90);assert.equal(dipAngle([[0,0],[5,0]]),0);
  g.sections[0].dip.points=[[3,4],[10,10]];assert.throws(()=>parseMineGeometry(g),/no coinciden/);
  assert.equal(nearestOnSegments([5,6],[[[0,0],[10,10]]],.1),null);
});
test('project round trip retains mine geometry and measurements, CSV and return packet use CAD',()=>{
  const p=newProject();p.mode='larga';p.mineGeometry=fixture();p.layouts.larga={width:20,height:20,depth:20,spacing:5,rings:2,holes:[{id:'h',ring:1,role:'produccion',collar:[3,10,3],toe:[10,10,10],pieces:0,timeMs:null}]};p.mineGeometry.sections[0].dip={modelId:'vein',points:[[3,3],[10,10]]};
  assert.deepEqual(parseProject(JSON.parse(JSON.stringify(p))),p);assert.equal(stats(p).volume,null);assert.equal(stats(p).tonnes,null);
  const returned=holesForViewer(p);assert.deepEqual(returned.holes[0].collar,[428810,2983997,1773]);assert.deepEqual(returned.sections[0].pointCAD,[428810,2984000,1770]);assert(csv(p).includes('428810'));
  const bad=structuredClone(p);bad.layouts.larga.rings=3;assert.throws(()=>parseProject(bad),/no coinciden/);
});
test('viewer exporter and return parser agree on the same geometric basis',async()=>{
  const url=new URL('../../../../Underground-publicacion-v11/bl-blast-exchange.js',import.meta.url).href;
  const {createBlastProject,blastBasis}=await import(url);const {parseDrilling}=await import(new URL('../../../../Underground-publicacion-v11/bl-zone-geometry.js',import.meta.url).href);
  const zone={schema:'minecad-bl-zone/1',id:'z',name:'Piloto',mine:'Mina',level:'1770',updatedAt:'2026-12-17',anchor:[428800,2984000],azimuth:90,plan:[[428800,2984000],[428820,2984000],[428820,2984020],[428800,2984020]],profile:[[0,1770],[20,1770],[20,1790],[0,1790]],sources:[{path:'vein',fingerprint:'sha',role:'veta',category:'geologia',selected:true}],sectionSpec:{start:2,end:18,spacing:8}};
  const positions=new Float64Array([428800,2984000,1770,428820,2984000,1790,428820,2984020,1790]);
  const base=parseProject(createBlastProject(zone,[{path:'vein',name:'Veta',role:'veta',category:'geologia',fingerprint:'sha',positions}]));assert.equal(base.layouts.larga.holes.length,0);assert.equal(base.mineGeometry!.sections.length,3);assert.equal(base.mineGeometry!.basis,blastBasis(zone));
  base.layouts.larga.holes=[{id:'test',ring:1,role:'produccion',collar:[1,2,3],toe:[2,2,5],pieces:0,timeMs:null}];
  const packet=holesForViewer(base);assert.deepEqual(parseDrilling(packet),packet);
  const invalid=structuredClone(packet);invalid.holes[0].toe[0]+=2;assert.throws(()=>parseDrilling(invalid),/plano/);
});
