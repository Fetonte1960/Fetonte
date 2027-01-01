// Estratto/adattato dal renderer Termodel Web di Diego Quattrone:
// https://github.com/Fetonte1960/Termodel_front/blob/main/docs/termodel-ui-demo/app.js
// Funzioni geometriche e fit originali; questo involucro è indipendente.
// Nessuna scrittura o dipendenza dal servizio, dal CAD o dal database Termodel.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const stage=document.getElementById('viewer');
const status=document.getElementById('status');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x171d24);
const camera=new THREE.PerspectiveCamera(42,1,0.01,1000);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2));
stage.appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;
controls.dampingFactor=0.07;
controls.enablePan=true;
scene.add(new THREE.HemisphereLight(0xfff6e5,0x40516a,1.9));
const light=new THREE.DirectionalLight(0xffffff,2.4);
light.position.set(4,7,5);
scene.add(light);
const modelGroup=new THREE.Group(),edgeGroup=new THREE.Group();
scene.add(modelGroup,edgeGroup);
let floor=null,homeView=null,currentData=null;
const subterraneanGroup=new THREE.Group();scene.add(subterraneanGroup);subterraneanGroup.visible=true;
const axisStudyGroup=new THREE.Group();scene.add(axisStudyGroup);axisStudyGroup.visible=false;
const kingStudyGroup=new THREE.Group();scene.add(kingStudyGroup);kingStudyGroup.visible=false;
const constructionSectionGroup=new THREE.Group(),constructionPhase3Group=new THREE.Group(),constructionPhase1Group=new THREE.Group();scene.add(constructionSectionGroup,constructionPhase3Group,constructionPhase1Group);constructionSectionGroup.visible=false;constructionPhase3Group.visible=false;constructionPhase1Group.visible=false;
let constructionPhase=0,constructionStartPose=null;
function setConstructionStudy(show,phase=2){
 constructionPhase=show?phase:0;setAxisStudy(show);setKingStudy(show);
 constructionSectionGroup.visible=constructionPhase===2;constructionPhase3Group.visible=constructionPhase===3;constructionPhase1Group.visible=constructionPhase===1;
 const bt=document.getElementById('constructionStudy');if(bt){bt.setAttribute('aria-pressed',String(!!show));bt.textContent=show?'Cantiere provvisorio · Fase '+phase:'Cantiere provvisorio';}
}
function buildConstructionSection(data){
 const m=data.metadata?.provisionalConstructionSection;if(!m)return;
 const [x,y]=m.centerXY,z=m.localZ,half=m.sideM/2;
 const mat=new THREE.MeshBasicMaterial({color:0x82c4d6,transparent:true,opacity:.11,side:THREE.DoubleSide,depthWrite:false});
 function panel(x0,x1,y0,y1){
  if(x1<=x0||y1<=y0)return;
  const slab=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,y1-y0),mat);
  slab.rotation.x=-Math.PI/2;slab.position.set(...fromTermodelPoint([(x0+x1)/2,(y0+y1)/2,z]));constructionSectionGroup.add(slab);
 }
 const o=m.opening;
 if(o){
  panel(x-half,o.northX,y-half,y+half);panel(o.southX,x+half,y-half,y+half);
  panel(o.northX,o.southX,y-half,o.westY);panel(o.northX,o.southX,o.eastY,y+half);
  const corners=[[o.northX,o.westY,z],[o.southX,o.westY,z],[o.southX,o.eastY,z],[o.northX,o.eastY,z]].map(p=>new THREE.Vector3(...fromTermodelPoint(p)));
  const rimMat=new THREE.MeshBasicMaterial({color:0xffbc40,depthTest:false,depthWrite:false});
  for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4],dir=b.clone().sub(a);const length=dir.length();
   const edge=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,length,12),rimMat);edge.position.copy(a.clone().lerp(b,.5));edge.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());edge.renderOrder=212;constructionSectionGroup.add(edge);
  }

  const k=data.metadata?.kingChamberStudy;
  if(k){
   for(const [xx,yy,zz] of [[o.northX,o.westY,k.connectionStudy.z],[o.northX,o.eastY,k.connectionStudy.z],[o.southX,o.westY,k.interiorFloor.z],[o.southX,o.eastY,k.interiorFloor.z]]){
    const from=new THREE.Vector3(...fromTermodelPoint([xx,yy,zz])),to=new THREE.Vector3(...fromTermodelPoint([xx,yy,z]));
    const bar=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,to.distanceTo(from),10),new THREE.MeshBasicMaterial({color:0xffbc40,transparent:true,opacity:.8,depthTest:false,depthWrite:false}));
    bar.position.copy(from.clone().lerp(to,.5));bar.renderOrder=211;constructionSectionGroup.add(bar);
   }
  }
 }else panel(x-half,x+half,y-half,y+half);
 const outlinePoints=[[x-half,y-half,z],[x+half,y-half,z],[x+half,y+half,z],[x-half,y+half,z],[x-half,y-half,z]].map(p=>new THREE.Vector3(...fromTermodelPoint(p)));
 const outline=new THREE.Line(new THREE.BufferGeometry().setFromPoints(outlinePoints),new THREE.LineBasicMaterial({color:0x71d4ee,depthTest:false,depthWrite:false}));outline.renderOrder=206;constructionSectionGroup.add(outline);
 const marker=new THREE.Mesh(new THREE.SphereGeometry(.35,16,10),new THREE.MeshBasicMaterial({color:0x71d4ee,depthTest:false,depthWrite:false}));marker.position.set(...fromTermodelPoint([x,y,z]));marker.renderOrder=212;constructionSectionGroup.add(marker);

 for(const item of m.temporaryStock?.elements||[]){
  const ns=item.orientation==='NS'?item.lengthM:item.widthM,ew=item.orientation==='NS'?item.widthM:item.lengthM;
  const geometry=new THREE.BoxGeometry(ns,item.heightM,ew);
  const beam=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:item.color,roughness:.82}));
  beam.position.set(...fromTermodelPoint([item.centerXY[0],item.centerXY[1],z+item.heightM/2]));constructionSectionGroup.add(beam);
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial({color:0x49332b}));edges.position.copy(beam.position);constructionSectionGroup.add(edges);
 }

 buildConstructionPhase1(data);
 buildConstructionPhase3(data);
 setConstructionStudy(false);
}
function buildConstructionPhase1(data){
 const p=data.metadata?.kingChamberStudy?.interiorFloor;if(!p)return;
 const x0=p.northX,x1=p.southX,y0=p.westY,y1=p.eastY,z=p.z;
 // Ingombro interno noto; spessore grafico soltanto. Altezza nominale agli imbocchi dei condotti.
 const h=1.10,t=.12,water=.85;
 const stone=new THREE.MeshStandardMaterial({color:0xb36f60,transparent:true,opacity:.75,roughness:.82});
 const edgeMat=new THREE.LineBasicMaterial({color:0xd9a095,depthTest:false,depthWrite:false,transparent:true,opacity:.65});
 function wall(xa,xb,ya,yb){
  const geometry=new THREE.BoxGeometry(xb-xa,h,yb-ya);
  const mesh=new THREE.Mesh(geometry,stone);mesh.position.set(...fromTermodelPoint([(xa+xb)/2,(ya+yb)/2,z+h/2]));constructionPhase1Group.add(mesh);
  const edge=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),edgeMat);edge.position.copy(mesh.position);edge.renderOrder=206;constructionPhase1Group.add(edge);
 }
 const cy=.70,passHalf=.525;
 wall(x0-t,x0,y0-t,cy-passHalf);wall(x0-t,x0,cy+passHalf,y1+t);wall(x1,x1+t,y0-t,y1+t);wall(x0,x1,y0-t,y0);wall(x0,x1,y1,y1+t);
 buildPortcullisStudy(data,constructionPhase1Group,cy);
 // Quota di manovra ipotetica sopra l'Anticamera (altezza rilevata nominale 3,79 m).
 // Impronta esattamente uguale al piano giallo di raccordo sottostante.
 const work=data.metadata.kingChamberStudy.connectionStudy,level=z+4.00;
 const workPlane=new THREE.Mesh(new THREE.PlaneGeometry(work.southX-work.northX,work.eastY-work.westY),new THREE.MeshBasicMaterial({color:0x9de5a8,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));
 workPlane.rotation.x=-Math.PI/2;workPlane.position.set(...fromTermodelPoint([(work.northX+work.southX)/2,(work.westY+work.eastY)/2,level]));workPlane.renderOrder=203;constructionPhase1Group.add(workPlane);
 const workCorners=[[work.northX,work.westY,level],[work.southX,work.westY,level],[work.southX,work.eastY,level],[work.northX,work.eastY,level],[work.northX,work.westY,level]].map(a=>new THREE.Vector3(...fromTermodelPoint(a)));
 const workRim=new THREE.Line(new THREE.BufferGeometry().setFromPoints(workCorners),new THREE.LineBasicMaterial({color:0xa8f3a5,depthTest:false,depthWrite:false}));workRim.renderOrder=213;constructionPhase1Group.add(workRim);
 const fluid=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,water,y1-y0),new THREE.MeshBasicMaterial({color:0x26b8ed,transparent:true,opacity:.34,depthWrite:false}));fluid.position.set(...fromTermodelPoint([(x0+x1)/2,(y0+y1)/2,z+water/2]));constructionPhase1Group.add(fluid);
 const surface=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,y1-y0),new THREE.MeshBasicMaterial({color:0x49c7f5,transparent:true,opacity:.62,side:THREE.DoubleSide,depthWrite:false}));surface.rotation.x=-Math.PI/2;surface.position.set(...fromTermodelPoint([(x0+x1)/2,(y0+y1)/2,z+water]));surface.renderOrder=204;constructionPhase1Group.add(surface);
}
function buildPortcullisStudy(data,group,cy){
 const k=data.metadata.kingChamberStudy,axis=data.metadata.pyramidAxisStudy.centerXYZ[0],z=k.interiorFloor.z;
 // Petrie §54: 113.7 e 229.8 pollici a sud dell'asse; M&R IV pp. 45–48.
 const n=axis+113.7*.0254,s=axis+229.8*.0254,inner=.525,outer=.825,thick=.20,grooveDepth=.08;
 const granite=new THREE.MeshStandardMaterial({color:0xb36f60,roughness:.88,transparent:true,opacity:.78});
 const stoneUpper=new THREE.MeshStandardMaterial({color:0xb36f60,roughness:.88,transparent:true,opacity:.25,depthWrite:false});
 const limestone=new THREE.MeshStandardMaterial({color:0xc9b78e,roughness:.9,transparent:true,opacity:.48});
 const wood=new THREE.MeshStandardMaterial({color:0x9b683c,roughness:.84});
 const trim=new THREE.MeshStandardMaterial({color:0x5d3d22,roughness:.9});
 const dark=new THREE.MeshStandardMaterial({color:0x614d39,roughness:.9});
 function block(xa,xb,ya,yb,za,zb,mat){
  if(xb<=xa||yb<=ya||zb<=za)return;
  const g=new THREE.BoxGeometry(xb-xa,zb-za,yb-ya);
  const m=new THREE.Mesh(g,mat);m.position.set(...fromTermodelPoint([(xa+xb)/2,(ya+yb)/2,(za+zb)/2]));group.add(m);
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(g),new THREE.LineBasicMaterial({color:0x53392d,transparent:true,opacity:.46}));edges.position.copy(m.position);group.add(edges);
 }
 const slots=[s-1.95,s-1.25,s-.55].map(x=>({a:x,b:x+.55,from:z}));const leafA=slots[0].a-.08-.43;
 const guides=[{a:leafA,b:leafA+.43,from:z+1.11},...slots];
 for(const sign of [-1,1]){
  const h=sign===1?2.59:2.80;
  const side=(a,b,inset,bottom,top,mat)=>{
   const ya=cy+sign*(inner+inset),yb=cy+sign*(outer+thick);
   block(a,b,Math.min(ya,yb),Math.max(ya,yb),bottom,top,mat);
  };
  let start=n;
  for(const g of guides){
   side(start,g.a,0,z,z+h,granite);
   if(g.from>z)side(g.a,g.b,0,z,g.from,granite);
   side(g.a,g.b,grooveDepth,g.from,z+h,granite);start=g.b;
  }
  side(start,s,0,z,z+h,granite);
  const yOuter1=cy+sign*outer,yOuter2=cy+sign*(outer+thick);
  block(n,s,Math.min(yOuter1,yOuter2),Math.max(yOuter1,yOuter2),z+h,z+3.79,stoneUpper);
  // Tratti di accesso; copertura omessa nella vista di studio per rendere leggibile il meccanismo.
  for(const [a,b] of [[axis+61.7*.0254,n],[s,k.interiorFloor.northX]]){
   const ya=cy+sign*inner,yb=cy+sign*(inner+thick);
   block(a,b,Math.min(ya,yb),Math.max(ya,yb),z,z+1.11,limestone);
  }
 }
 // Due lastre superstiti (Granite Leaf), sovrapposte e non rappresentate come mobili.
 const leafHalf=inner+grooveDepth;
 block(leafA+.015,leafA+.415,cy-leafHalf,cy+leafHalf,z+1.11,z+1.775,granite);
 block(leafA+.015,leafA+.415,cy-leafHalf,cy+leafHalf,z+1.775,z+2.44,granite);
 // Ricostruzione lignea distinta: tre paratoie, una abbassata, due sollevate.
 for(let i=0;i<slots.length;i++){
  const g=slots[i],cx=(g.a+g.b)/2,bottom=z+(i===2?0:1.04);
  block(cx-.10,cx+.10,cy-leafHalf,cy+leafHalf,bottom,bottom+1.14,wood);
  for(const yy of [cy-.38,cy+.38])block(cx-.15,cx+.15,yy-.045,yy+.045,bottom,bottom+1.14,trim);
 }
 // Dispositivo ligneo di deflusso (ipotetico): attraversa la paratoia abbassata e convoglia verso il gradino.
 const spoutStart=slots[2].a+.275,zPipe=z+.23;
 function tube(a,b,r,mat){
  const A=new THREE.Vector3(...fromTermodelPoint(a)),B=new THREE.Vector3(...fromTermodelPoint(b)),delta=B.clone().sub(A);
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,delta.length(),14),mat);mesh.position.copy(A.clone().lerp(B,.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());group.add(mesh);
 }
 const out=[40.15,.79,z+.10];tube([spoutStart+.35,cy,zPipe],[spoutStart-.4,cy,zPipe],.105,trim);
 tube([spoutStart-.4,cy,zPipe],out,.09,wood);
 // Rubinetto a maniglia traversa, volutamente stilizzato.
 tube([spoutStart-.42,cy,zPipe],[spoutStart-.42,cy,zPipe+.38],.055,dark);
 tube([spoutStart-.42,cy-.21,zPipe+.38],[spoutStart-.42,cy+.21,zPipe+.38],.04,dark);
 // Secondo cassone sulla slitta in sommità, dopo lo scarico del monolite. 
 const gg=data.metadata.grandGallery,platform=data.metadata.liftingPlatform,theta=gg.inclinationDeg*Math.PI/180;
 const L=platform.lengthM,W=1.78,H=.80,wall=.095,endOffset=1.05;
 const dist=endOffset+L/2, step=gg.stepFloorCenterXYZ;
 const center=[step[0]-dist*Math.cos(theta)-.52*Math.sin(theta),step[1],step[2]-dist*Math.sin(theta)+.52*Math.cos(theta)];
 const tank=new THREE.Group();tank.position.set(...fromTermodelPoint(center));tank.rotation.z=theta;group.add(tank);
 function tankPart(l,h,w,x,y,zz,mat){const mesh=new THREE.Mesh(new THREE.BoxGeometry(l,h,w),mat);mesh.position.set(x,y,zz);tank.add(mesh);const e=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),new THREE.LineBasicMaterial({color:0x53392d}));e.position.copy(mesh.position);tank.add(e);}
 tankPart(L,.40,platform.widthM,0,.20,0,trim);
 tankPart(L,H,wall,0,.4+H/2,-W/2+wall/2,wood);tankPart(L,H,wall,0,.4+H/2,W/2-wall/2,wood);
 tankPart(wall,H,W-wall*2,-L/2+wall/2,.4+H/2,0,wood);tankPart(wall,H,W-wall*2,L/2-wall/2,.4+H/2,0,wood);
 // Breve guida azzurra del percorso (non animazione del flusso).
 const streamMat=new THREE.MeshBasicMaterial({color:0x39c6f5,transparent:true,opacity:.7});
 tube(out,[39.32,.79,z-.52],.055,streamMat);
}
function frameKingBasin(){
 const p=currentData?.metadata?.kingChamberStudy?.interiorFloor;if(!p)return;
 constructionStartPose={position:camera.position.clone(),target:controls.target.clone()};
 const target=new THREE.Vector3(...fromTermodelPoint([(p.northX+p.southX)/2-6,(p.westY+p.eastY)/2,p.z-1]));
 controls.autoRotate=false;document.getElementById('rotate').setAttribute('aria-pressed','false');
 controls.target.copy(target);camera.up.set(0,1,0);camera.position.copy(target.clone().add(new THREE.Vector3(-15,13,18)));camera.updateProjectionMatrix();controls.update();
}
function buildConstructionPhase3(data){
 const m=data.metadata?.provisionalConstructionSection,p=m?.phase3,k=data.metadata?.kingChamberStudy;if(!p||!k)return;
 const [x,y]=m.centerXY,z=m.localZ,half=m.sideM/2,o=p.opening;
 const material=new THREE.MeshBasicMaterial({color:0x82c4d6,transparent:true,opacity:.11,side:THREE.DoubleSide,depthWrite:false});
 function panel(x0,x1,y0,y1,mat=material,level=z){if(x1<=x0||y1<=y0)return;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,y1-y0),mat);mesh.rotation.x=-Math.PI/2;mesh.position.set(...fromTermodelPoint([(x0+x1)/2,(y0+y1)/2,level]));constructionPhase3Group.add(mesh);}
 panel(x-half,o.northX,y-half,y+half);panel(o.southX,x+half,y-half,y+half);panel(o.northX,o.southX,y-half,o.westY);panel(o.northX,o.southX,o.eastY,y+half);
 const closed=p.closedFootprint;
 panel(closed.northX,closed.southX,closed.westY,closed.eastY,new THREE.MeshBasicMaterial({color:0xc2b7a2,transparent:true,opacity:.62,side:THREE.DoubleSide,depthWrite:false}),z+.025);
 constructionPhase3Group.children.forEach(o=>o.userData.skipOverview=true);
 function connect(a,b,r,color){const from=new THREE.Vector3(...fromTermodelPoint(a)),to=new THREE.Vector3(...fromTermodelPoint(b)),delta=to.clone().sub(from),len=delta.length();const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,10),new THREE.MeshBasicMaterial({color,depthTest:false,depthWrite:false}));mesh.position.copy(from.clone().lerp(to,.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());mesh.renderOrder=212;constructionPhase3Group.add(mesh);}
 const corners=[[o.northX,o.westY,z],[o.southX,o.westY,z],[o.southX,o.eastY,z],[o.northX,o.eastY,z]];
 for(let i=0;i<4;i++){connect(corners[i],corners[(i+1)%4],.13,0xffbc40);connect([corners[i][0],corners[i][1],k.connectionStudy.z],corners[i],.065,0xffbc40);}
 // Prosecuzione ipotetica del vano verso la sommità: piramidion di studio, non rilievo.
 const apex=data.metadata?.pyramidAxisStudy?.apexXYZ;
 if(apex){
  const capSide=5, topOpeningSide=3, capZ=apex[2]-capSide*m.originalHeightM/m.baseSideM;
  const [cx,cy]=apex, h=capSide/2, q=topOpeningSide/2;
  const crown=[[cx-q,cy-q,capZ],[cx+q,cy-q,capZ],[cx+q,cy+q,capZ],[cx-q,cy+q,capZ]];
  const cap=[[cx-h,cy-h,capZ],[cx+h,cy-h,capZ],[cx+h,cy+h,capZ],[cx-h,cy+h,capZ]];
  for(let i=0;i<4;i++){
   connect(corners[i],crown[i],.065,0xffbc40);
   connect(crown[i],crown[(i+1)%4],.10,0xffbc40);
   connect(cap[i],cap[(i+1)%4],.075,0x71d4ee);
   connect(cap[i],apex,.06,0x71d4ee);
  }
  panel(cx-h,cx-q,cy-h,cy+h,material,capZ);
  panel(cx+q,cx+h,cy-h,cy+h,material,capZ);
  panel(cx-q,cx+q,cy-h,cy-q,material,capZ);
  panel(cx-q,cx+q,cy+q,cy+h,material,capZ);
 }
 const outer=[[x-half,y-half,z],[x+half,y-half,z],[x+half,y+half,z],[x-half,y+half,z],[x-half,y-half,z]].map(v=>new THREE.Vector3(...fromTermodelPoint(v)));
 const outline=new THREE.Line(new THREE.BufferGeometry().setFromPoints(outer),new THREE.LineBasicMaterial({color:0x71d4ee,depthTest:false,depthWrite:false}));outline.renderOrder=206;outline.userData.skipOverview=true;constructionPhase3Group.add(outline);
}
function frameUpperConstruction(){
 const m=currentData?.metadata?.provisionalConstructionSection,a=currentData?.metadata?.pyramidAxisStudy?.apexXYZ;if(!m?.phase3||!a)return;
 const o=m.phase3.opening,low=currentData.metadata.kingChamberStudy.connectionStudy.z;
 const box=new THREE.Box3();
 for(const x of [Math.min(o.northX,a[0]-2.5),Math.max(o.southX,a[0]+2.5)])for(const y of [Math.min(o.westY,a[1]-2.5),Math.max(o.eastY,a[1]+2.5)])for(const z of [low,a[2]])box.expandByPoint(new THREE.Vector3(...fromTermodelPoint([x,y,z])));
 const target=box.getCenter(new THREE.Vector3()),D=new THREE.Vector3(1.2,.30,1.25).normalize(),right=new THREE.Vector3(0,1,0).cross(D).normalize(),up=D.clone().cross(right).normalize();
 const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2),tanH=tanV*Math.max(camera.aspect,.1);let distance=0;
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
  const v=new THREE.Vector3(x,y,z).sub(target);distance=Math.max(distance,v.dot(D)+1.08*Math.max(Math.abs(v.dot(right))/tanH,Math.abs(v.dot(up))/tanV));
 }
 controls.autoRotate=false;document.getElementById('rotate').setAttribute('aria-pressed','false');
 controls.target.copy(target);camera.up.set(0,1,0);camera.position.copy(target.clone().addScaledVector(D,distance));camera.updateProjectionMatrix();controls.update();
}
document.getElementById('constructionStudy').onclick=()=>{
 if(constructionPhase===0){setConstructionStudy(true,1);frameKingBasin();}
 else if(constructionPhase===1){setConstructionStudy(true,2);if(constructionStartPose){camera.position.copy(constructionStartPose.position);controls.target.copy(constructionStartPose.target);controls.update();constructionStartPose=null;}}
 else if(constructionPhase===2){setConstructionStudy(true,3);frameUpperConstruction();}
 else setConstructionStudy(false);
};

function setKingStudy(show){kingStudyGroup.visible=!!show;document.getElementById('kingStudy')?.setAttribute('aria-pressed',String(!!show));}
function buildKingStudy(data){
 const m=data.metadata?.kingChamberStudy;if(!m)return;
 function slab(p,color,opacity){
  const thickness=.12,geometry=new THREE.BoxGeometry(p.southX-p.northX,thickness,p.eastY-p.westY);
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,opacity,transparent:true,side:THREE.DoubleSide,roughness:.8}));
  const center=fromTermodelPoint([(p.northX+p.southX)/2,(p.westY+p.eastY)/2,p.z-thickness/2]);mesh.position.set(...center);kingStudyGroup.add(mesh);
  const edge=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial({color,depthTest:false,depthWrite:false}));edge.position.copy(mesh.position);edge.renderOrder=205;kingStudyGroup.add(edge);
 }
 slab(m.interiorFloor,0xb36f60,.78);slab(m.connectionStudy,0xe5b25e,.45);
 setKingStudy(false);
}


function setAxisStudy(show){axisStudyGroup.visible=!!show;document.getElementById('axisStudy')?.setAttribute('aria-pressed',String(!!show));}
function buildAxisStudy(data){
 const m=data.metadata?.pyramidAxisStudy;if(!m)return;
 const from=new THREE.Vector3(...fromTermodelPoint(m.centerXYZ)),to=new THREE.Vector3(...fromTermodelPoint(m.apexXYZ)),landing=new THREE.Vector3(...fromTermodelPoint(m.landingXYZ));
 const height=to.distanceTo(from),mat=new THREE.MeshBasicMaterial({color:0xffdd45,depthTest:false,depthWrite:false});
 const axis=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,height,12),mat);axis.position.copy(from.clone().lerp(to,.5));axis.renderOrder=210;axisStudyGroup.add(axis);
 const projection=new THREE.Vector3(from.x,landing.y,from.z);
 const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([projection,landing]),new THREE.LineDashedMaterial({color:0xffdd45,dashSize:.55,gapSize:.3,depthTest:false,depthWrite:false}));line.computeLineDistances();line.renderOrder=210;axisStudyGroup.add(line);
 for(const p of [projection,landing]){const m=new THREE.Mesh(new THREE.SphereGeometry(.24,12,8),mat);m.position.copy(p);m.renderOrder=211;axisStudyGroup.add(m);}
 setAxisStudy(false);
}


function setSubterranean(show){subterraneanGroup.visible=!!show;document.getElementById('subterranean')?.setAttribute('aria-pressed',String(!!show));}
function buildSubterranean(data){
 const m=data.metadata?.subterraneanStudy;if(!m)return;
 const c=m.chamber,p=m.northPassage,b=m.blindPassage,k=m.sideRecess,q=m.ancientPit;
 const wall=new THREE.MeshStandardMaterial({color:0xc5ad84,side:THREE.DoubleSide,transparent:true,opacity:.38,roughness:1,depthWrite:false});
 const stone=new THREE.MeshStandardMaterial({color:0xb6a184,side:THREE.DoubleSide,roughness:1});
 const lid=new THREE.MeshStandardMaterial({color:0xc5ad84,side:THREE.DoubleSide,transparent:true,opacity:.13,roughness:1,depthWrite:false});
 const edge=new THREE.LineBasicMaterial({color:0xd8c3a0,transparent:true,opacity:.6});
 function surface(v,mat,outline=true){
  const g=new THREE.BufferGeometry(),xyz=v.flatMap(a=>fromTermodelPoint(a));g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  const ind=[];for(let i=1;i<v.length-1;i++)ind.push(0,i,i+1);g.setIndex(ind);g.computeVertexNormals();subterraneanGroup.add(new THREE.Mesh(g,mat));
  if(outline)subterraneanGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(v.map(a=>new THREE.Vector3(...fromTermodelPoint(a)))),edge));
 }
 const x0=c.northX,x1=c.southX,ye0=c.eastYN,ye1=c.eastYS,yw0=c.westYN,yw1=c.westYS,r=c.roofZ,f=c.eastFloorZ;
 const northDoor=[ye0-p.widthM,ye0],southDoor=[ye1-b.widthM,ye1];
 // Pareti con aperture reali nelle relative posizioni; tetto trasparente.
 surface([[x0,yw0,f],[x0,northDoor[0],f],[x0,northDoor[0],r],[x0,yw0,r]],wall);
 surface([[x0,northDoor[0],p.roofZ],[x0,ye0,p.roofZ],[x0,ye0,r],[x0,northDoor[0],r]],wall);
 surface([[x0,northDoor[0],f],[x0,ye0,f],[x0,ye0,p.floorZ],[x0,northDoor[0],p.floorZ]],wall);
 surface([[x1,yw1,b.floorZ],[x1,southDoor[0],b.floorZ],[x1,southDoor[0],r],[x1,yw1,r]],wall);
 surface([[x1,southDoor[0],b.roofZ],[x1,ye1,b.roofZ],[x1,ye1,r],[x1,southDoor[0],r]],wall);
 surface([[x0,ye0,f],[x1,ye1,b.floorZ],[x1,ye1,r],[x0,ye0,r]],wall);
 surface([[x0,yw0,f],[x1,yw1,f],[x1,yw1,r],[x0,yw0,r]],wall);
 surface([[x0,yw0,r],[x1,yw1,r],[x1,ye1,r],[x0,ye0,r]],lid);
 // Pavimento orientale e pozzo: foro a losanga sulla parte bassa, profilo occidentale a rocce residue.
 const split=(Math.min(ye0,ye1)+Math.max(yw0,yw1))/2;
 const diamond=(cx,cy,side,z)=>{const a=side/Math.sqrt(2);return [[cx-a,cy,z],[cx,cy-a,z],[cx+a,cy,z],[cx,cy+a,z]];};
 const pitTop=diamond(q.centerX,q.centerY,q.upperSideM,f),pitBottom=diamond(q.centerX,q.centerY,q.upperSideM,f-q.upperDepthM);
 const eastContour=[[x0,split,f],[x1,split,f],[x1,ye1,f],[x0,ye0,f]];
 function polygonHole(outer,hole,z,mat){
  const O=outer.map(v=>new THREE.Vector2(v[0],v[1])),H=hole.map(v=>new THREE.Vector2(v[0],v[1])),idx=THREE.ShapeUtils.triangulateShape(O,[H]),v=[...outer,...hole];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v.flatMap(a=>fromTermodelPoint([a[0],a[1],z])),3));g.setIndex(idx.flat());g.computeVertexNormals();subterraneanGroup.add(new THREE.Mesh(g,mat));
 }
 polygonHole(eastContour,pitTop,f,stone);
 const lowerX=q.centerX-(q.upperSideM-q.lowerSideM)/Math.sqrt(2),deep=f-q.upperDepthM-q.lowerDepthM;
 const pitSmall=diamond(lowerX,q.centerY,q.lowerSideM,f-q.upperDepthM),pitDeep=diamond(lowerX,q.centerY,q.lowerSideM,deep);
 for(let i=0;i<4;i++){const j=(i+1)%4;surface([pitTop[i],pitTop[j],pitBottom[j],pitBottom[i]],wall);surface([pitSmall[i],pitSmall[j],pitDeep[j],pitDeep[i]],wall);}
 // Due lati della sezione minore coincidono con quelli originari: la risega occupa soltanto il lato sud.
 surface([pitBottom[1],pitBottom[2],pitSmall[2],pitSmall[1]],stone);
 surface([pitBottom[2],pitBottom[3],pitSmall[3],pitSmall[2]],stone);surface(pitDeep,stone);
 const rows=7,cols=8;const grid=[];
 for(let i=0;i<=rows;i++){const u=i/rows,x=x0+(x1-x0)*u,ww=yw0+(yw1-yw0)*u;
  const row=[];for(let j=0;j<=cols;j++){const t=j/cols,y=split+(ww-split)*t;const ridge=t===0?0:(r-f-.25)*Math.pow(t,.8)*(.47+.53*Math.abs(Math.sin(2.9*i+1.3*j)));row.push([x,y,f+ridge]);}grid.push(row);}
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){surface([grid[i][j],grid[i+1][j],grid[i+1][j+1]],stone,false);surface([grid[i][j],grid[i+1][j+1],grid[i][j+1]],stone,false);}
 // Corridoio orizzontale inferiore e rientranza K.
 const start=p.startXYZ[0],yHi=ye0,yLo=yHi-p.widthM;
 const qN=p.startXYZ[2],join=Math.min(start+.53,k.northX);
 surface([[start,yLo,qN],[start,yHi,qN],[join,yHi,p.floorZ],[join,yLo,p.floorZ]],stone);
 surface([[join,yLo,p.floorZ],[join,yHi,p.floorZ],[x0,yHi,p.floorZ],[x0,yLo,p.floorZ]],stone);
 surface([[start,yHi,qN],[x0,yHi,p.floorZ],[x0,yHi,p.roofZ],[join,yHi,p.roofZ]],wall);
 surface([[start,yLo,qN],[k.northX,yLo,p.floorZ],[k.northX,yLo,p.roofZ],[join,yLo,p.roofZ]],wall);
 surface([[k.southX,yLo,p.floorZ],[x0,yLo,p.floorZ],[x0,yLo,p.roofZ],[k.southX,yLo,p.roofZ]],wall);
 surface([[join,yLo,p.roofZ],[join,yHi,p.roofZ],[x0,yHi,p.roofZ],[x0,yLo,p.roofZ]],lid);
 const kr=p.floorZ+k.heightM,kw=yLo-k.depthM;
 surface([[k.northX,yLo,p.floorZ],[k.southX,yLo,p.floorZ],[k.southX,kw,p.floorZ],[k.northX,kw,p.floorZ]],stone);
 surface([[k.northX,yLo,p.floorZ],[k.northX,kw,p.floorZ],[k.northX,kw,kr],[k.northX,yLo,kr]],wall);
 surface([[k.southX,yLo,p.floorZ],[k.southX,kw,p.floorZ],[k.southX,kw,kr],[k.southX,yLo,kr]],wall);
 surface([[k.northX,kw,p.floorZ],[k.southX,kw,p.floorZ],[k.southX,kw,kr],[k.northX,kw,kr]],wall);
 surface([[k.northX,yLo,kr],[k.southX,yLo,kr],[k.southX,kw,kr],[k.northX,kw,kr]],lid);
 // Cunicolo meridionale cieco: sezione progressivamente irregolare, piccolo doppio gomito.
 const bc0=ye1-b.widthM/2,bl=b.endX-b.startX;
 const section=(x,y,w,z)=>[[x,y-w/2,z-.76],[x,y+w/2,z-.76],[x,y+w/2,z],[x,y-w/2,z]];
 const sections=[section(b.startX,bc0,b.widthM,b.roofZ),section(b.startX+bl*.55,bc0,.74,b.roofZ+.025),section(b.startX+bl*.65,b.endCenterY,.72,b.roofZ+.06),section(b.endX,b.endCenterY,.66,b.endRoofZ)];
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<4;j++){const n=(j+1)%4;surface([sections[i][j],sections[i][n],sections[i+1][n],sections[i+1][j]],j===0?stone:j===2?lid:wall);}
 surface(sections.at(-1),stone);
 setSubterranean(true);
}
document.getElementById('wellShaft').onclick=()=>{restoreAll();setConstructionStudy(false);if(floor)floor.visible=false;stopOrbit();fitCueObjects([.18,.28,1],'WELL-',[],[],true);};
document.getElementById('subterranean').onclick=()=>{
 restoreAll();setConstructionStudy(false);setSubterranean(true);if(floor)floor.visible=false;stopOrbit();
 const m=currentData?.metadata?.subterraneanStudy;if(!m)return;
 const c=m.chamber,p=m.northPassage,b=m.blindPassage;
 const target=new THREE.Vector3(...fromTermodelPoint([(p.startXYZ[0]+b.endX)/2,(c.westYN+c.eastYN)/2,c.eastFloorZ]));
 controls.target.copy(target);camera.up.set(0,1,0);camera.position.copy(target.clone().add(new THREE.Vector3(-23,29,39)));camera.updateProjectionMatrix();controls.update();
};
function primitiveFilterData(primitive){return {id:primitive.id||'',tipo:primitive.tipo||''};}
function fromTermodelPoint(vertex) {
  // Termodel/Helix usa Z-up. Three.js usa Y-up.
  return [vertex[0], vertex[2], -vertex[1]];
}

function createMeshPrimitive(primitive) {
  if (!Array.isArray(primitive.vertices) || primitive.vertices.length === 0) return;

  const positions = [];
  primitive.vertices.forEach((vertex) => positions.push(...fromTermodelPoint(vertex)));

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

  if (Array.isArray(primitive.indices) && primitive.indices.length >= 3)
    geometry.setIndex(primitive.indices);

  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const opacity = Number.isFinite(primitive.opacity) ? primitive.opacity : 1;
  const material = new THREE.MeshStandardMaterial({
    color: primitive.color || '#A0522D',
    roughness: 0.82,
    metalness: 0,
    side: THREE.DoubleSide,
    transparent: opacity < 1,
    opacity
  });

  const filter = primitiveFilterData(primitive);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData = {
    numero: primitive.numero,
    id: primitive.id || '',
    tipo: primitive.tipo || '',
    descrizione: primitive.descrizione || '',
    parte: primitive.parte || '',
    filter
  };
  modelGroup.add(mesh);

  const edgeGeometry = new THREE.EdgesGeometry(geometry, 20);
  const edges = new THREE.LineSegments(
    edgeGeometry,
    new THREE.LineBasicMaterial({ color: 0x00e58a })
  );
  edges.userData = { filter };
  edgeGroup.add(edges);
}

function createLinePrimitive(primitive) {
  if (!Array.isArray(primitive.vertices) || primitive.vertices.length < 2) return;

  const positions = [];
  primitive.vertices.forEach((vertex) => positions.push(...fromTermodelPoint(vertex)));

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

  if (Array.isArray(primitive.indices) && primitive.indices.length >= 2)
    geometry.setIndex(primitive.indices);

  const line = new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({ color: primitive.color || '#00e58a' })
  );
  line.userData = { filter: primitiveFilterData(primitive) };
  modelGroup.add(line);
}

function updateFloor(box) {
  if (floor) {
    scene.remove(floor);
    floor.geometry.dispose();
    floor.material.dispose();
  }

  const size = new THREE.Vector3();
  box.getSize(size);
  const floorSize = Math.max(size.x, size.z, 10) * 2.2;

  floor = new THREE.Mesh(
    new THREE.PlaneGeometry(floorSize, floorSize),
    new THREE.MeshStandardMaterial({ color: 0xd3d3d3, roughness: 1, transparent:true, opacity:.18, depthWrite:false })
  );
  floor.rotation.x = -Math.PI / 2;
  // Coordinate Termodel: Z=quota verticale; Three.js usa Y verticale.
  floor.position.y = -22.09; // 852.6 in sopra il pavimento di base (Petrie), più 0.43 m di raccordo al nostro zero provvisorio.
  scene.add(floor);
}

function fitView() {
  const box = new THREE.Box3();
  for(const obj of modelGroup.children){if((obj.userData.id||obj.userData.filter?.id)!=='REF-PIRAMIDE-FACCIA-NORD')box.union(new THREE.Box3().setFromObject(obj));}
  if(subterraneanGroup.children.length)box.union(new THREE.Box3().setFromObject(subterraneanGroup));
  if (box.isEmpty()) return;
  updateFloor(box);
  // Il piano terreno resta visibile, ma non partecipa all'inquadratura del modello.

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const maxSize = Math.max(size.x, size.y, size.z, 1);
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const direction = new THREE.Vector3(1.2, 0.82, 1.25).normalize();
  const right = new THREE.Vector3(0,1,0).cross(direction).normalize();
  const up = direction.clone().cross(right).normalize();
  const tanV = Math.tan(fov/2), tanH = tanV * Math.max(camera.aspect,0.1);
  let distance=0;
  // Adatta il volume degli oggetti a entrambe le dimensioni della finestra.
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
    const v=new THREE.Vector3(x,y,z).sub(center);
    distance=Math.max(distance,v.dot(direction)+1.08*Math.max(Math.abs(v.dot(right))/tanH,Math.abs(v.dot(up))/tanV));
  }
  distance=Math.max(distance,1.0);
  const position = center.clone().add(direction.multiplyScalar(distance));

  camera.near = Math.max(0.01, distance / 1000);
  camera.far = Math.max(1000, distance * 50);
  camera.position.copy(position);
  camera.updateProjectionMatrix();

  controls.target.copy(center);
  controls.minDistance = 0.12;
  controls.maxDistance = Math.max(maxSize * 12, 30);
  controls.update();

  homeView = { position: position.clone(), target: center.clone() };
}

function disposeObject(group) {
  while(group.children.length){
    const object=group.children[0];group.remove(object);
    object.geometry?.dispose();object.material?.dispose();
  }
}
function renderModelData(data){
  if(data.format!=='TermodelWebModel'||data.version!==3||!Array.isArray(data.primitives)) throw new Error('Formato TermodelWebModel v3 non valido');
  currentData=data;
  disposeObject(modelGroup);disposeObject(edgeGroup);
  for(const primitive of data.primitives){
    if(primitive.kind==='mesh')createMeshPrimitive(primitive);
    else if(primitive.kind==='lineSegments')createLinePrimitive(primitive);
  }
  buildAxisStudy(data);
  buildKingStudy(data);
  buildConstructionSection(data);
  buildSubterranean(data);
  setTransferDemo(false);
  setEnvelope(false);
  fitView();
  if(!modelGroup.children.length)throw new Error('Nessuna geometria visualizzabile');
  const box=new THREE.Box3().setFromObject(modelGroup),size=new THREE.Vector3();
  box.getSize(size);
  const fmt=n=>n.toFixed(2).replace('.',',');
  status.textContent=data.metadata?.northFaceCorridor ? 'NFC: vano rilevato 9,06 × 2,10 m · ocra: portale ricostruito · linea ambra: sagoma ipotetica' : data.metadata?.grandGallery?.benchSlots ? 'Grande Galleria · 27 coppie sulle banchine + 1 coppia sul pianerottolo · interasse medio 1,72 m' : data.metadata?.queenChamber ? 'Camera Regina '+fmt(data.metadata.queenChamber.eastWestM)+' × '+fmt(data.metadata.queenChamber.northSouthM)+' m · H '+fmt(data.metadata.queenChamber.ridgeHeightM)+' m · '+data.primitives.length+' primitive' : data.metadata?.grandGallery ? 'Grande Galleria '+fmt(data.metadata.grandGallery.slopingLengthToStepM)+' m · H '+fmt(data.metadata.grandGallery.meanVerticalHeightM)+' m · 7 aggetti per lato' : data.metadata?.queenPassage ? 'Ascendente '+fmt(data.metadata.lengthReferenceM)+' m · corridoio Regina '+fmt(data.metadata.queenPassage.lengthFromGalleryNorthM)+' m · pendenza −0,285% · gradino −0,50 m' : data.metadata?.lengthReferenceM ? 'Cunicolo ascendente · L '+fmt(data.metadata.lengthReferenceM)+' m · sezione '+fmt(data.metadata.widthM)+' × '+fmt(data.metadata.heightNormalM)+' m · posa provvisoria' : 'JSON v3 · '+data.primitives.length+' primitiva/e · '+fmt(size.x)+' × '+fmt(size.z)+' × '+fmt(size.y)+' m';
  status.dataset.ready='true';
  for(const button of document.querySelectorAll('#chapters button[data-chapter]'))button.disabled=!cues.some(cue=>cue.name===button.dataset.chapter);
  document.body.dataset.viewerReady='true';
}
function resize(){
  const w=Math.max(stage.clientWidth,1),h=Math.max(stage.clientHeight,1);
  camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
}
new ResizeObserver(resize).observe(stage);resize();
let envelopeVisible=false;
function setEnvelope(value){envelopeVisible=value;for(const mesh of modelGroup.children){if((mesh.userData.id||mesh.userData.filter?.id)==='NFC-INVOLUCRO-IPOTESI')mesh.visible=value;}document.getElementById('envelope')?.setAttribute('aria-pressed',String(value));}
let lockVisible=true;
function setLock(value){
 lockVisible=value;
 for(const group of [modelGroup,edgeGroup])for(const mesh of group.children){if((mesh.userData.id||mesh.userData.filter?.id)==='MECC-QR-BLOCCO')mesh.visible=value;}
 document.getElementById('lock')?.setAttribute('aria-pressed',String(value));
}
document.getElementById('lock').onclick=()=>setLock(!lockVisible);
let faceVisible=true;
function setFace(value){
 faceVisible=value;
 for(const group of [modelGroup,edgeGroup])for(const mesh of group.children){if((mesh.userData.id||mesh.userData.filter?.id)==='REF-PIRAMIDE-FACCIA-NORD')mesh.visible=value;}
 document.getElementById('face')?.setAttribute('aria-pressed',String(value));
}
document.getElementById('face').onclick=()=>setFace(!faceVisible);
function setTransferDemo(value){
 for(const group of [modelGroup,edgeGroup])for(const mesh of group.children){
  const id=mesh.userData.id||mesh.userData.filter?.id||'';
  if(id.startsWith('DEMO-TRAVASO-'))mesh.visible=!!value;
  else if(value&&(id.startsWith('MECC-AS-CASSONE-')||id==='MECC-GG-FUNE-TRAZIONE'||id==='MECC-AS-FUNE-RECUPERO'))mesh.visible=false;
 }
}
function restoreAll(){setSubterranean(true);for(const group of [modelGroup,edgeGroup])for(const mesh of group.children)mesh.visible=true;setTransferDemo(false);setEnvelope(false);setLock(lockVisible);setFace(faceVisible);if(floor)floor.visible=true;}
document.getElementById('envelope').onclick=()=>setEnvelope(!envelopeVisible);
document.getElementById('portal').onclick=()=>{const p=currentData?.metadata?.northFaceCorridor;if(!p)return;restoreAll();setEnvelope(true);controls.autoRotate=false;document.getElementById('rotate').setAttribute('aria-pressed','false');const [x,y,z]=p.portalCenterXYZ;const target=new THREE.Vector3(...fromTermodelPoint([x+3.0,y,z+1.3]));controls.target.copy(target);camera.up.set(0,1,0);camera.position.copy(target.clone().add(new THREE.Vector3(-8,7,9)));camera.near=.005;camera.updateProjectionMatrix();controls.update();};
document.getElementById('junction').onclick=()=>{
 controls.autoRotate=false;document.getElementById('rotate').setAttribute('aria-pressed','false');
 const target=new THREE.Vector3(...fromTermodelPoint([-.20,.65,.25]));
 controls.target.copy(target);camera.up.set(0,1,0);camera.position.copy(target.clone().add(new THREE.Vector3(-4.5,4.2,5.5)));camera.near=.005;camera.updateProjectionMatrix();controls.update();
};
document.getElementById('passages').onclick=()=>{
 restoreAll();stopOrbit();fitCueObjects([.10,.18,1],'DC-',['AS-','GG-'],[],true);if(floor)floor.visible=false;
};
document.getElementById('queen').onclick=()=>{
 const q=currentData?.metadata?.queenChamber;if(!q)return;
 // Solo inquadratura: non altera i filtri né la visibilità del contesto.
 controls.autoRotate=false;document.getElementById('rotate').setAttribute('aria-pressed','false');
 const [x,y,z]=q.northEastXYZ;
 const target=new THREE.Vector3(...fromTermodelPoint([x+0.9,y-2.0,z+1.6]));
 controls.target.copy(target);camera.up.set(0,1,0);camera.position.copy(target.clone().add(new THREE.Vector3(-10,10,12)));camera.near=.005;camera.updateProjectionMatrix();controls.update();
};
document.getElementById('fit').onclick=()=>{restoreAll();fitView();};
document.getElementById('slots').onclick=()=>{
 const g=currentData?.metadata?.grandGallery;if(!g?.benchSlots)return;
 restoreAll();
 const hide=/^GG-(PARETE|AGGETTO|CORSO|SOFFITTO|PROFILO)/;
 for(const group of [modelGroup,edgeGroup])for(const mesh of group.children){const id=mesh.userData.id||mesh.userData.filter?.id||'';if(hide.test(id))mesh.visible=false;}
 controls.autoRotate=false;document.getElementById('rotate').setAttribute('aria-pressed','false');
 const a=g.northFloorCenterXYZ,b=g.stepFloorCenterXYZ;
 const target=new THREE.Vector3(...fromTermodelPoint(a.map((v,i)=>(v+b[i])/2)));
 controls.target.copy(target);camera.up.set(0,1,0);camera.position.copy(target.clone().add(new THREE.Vector3(-3,48,31)));camera.near=.005;camera.updateProjectionMatrix();controls.update();
};
document.getElementById('summit').onclick=()=>{
 const g=currentData?.metadata?.grandGallery;if(!g)return;
 const [x,y,z]=g.landingUpperCenterXYZ;
 controls.autoRotate=false;document.getElementById('rotate').setAttribute('aria-pressed','false');
 const target=new THREE.Vector3(...fromTermodelPoint([x+g.landingHorizontalLengthM*0.55,y,z]));
 controls.target.copy(target);camera.up.set(0,1,0);camera.position.copy(target.clone().add(new THREE.Vector3(-3.2,3.8,2.4)));camera.near=.005;camera.updateProjectionMatrix();controls.update();
};
document.getElementById('edges').onclick=()=>{edgeGroup.visible=!edgeGroup.visible;document.getElementById('edges').setAttribute('aria-pressed',String(edgeGroup.visible));};
document.getElementById('rotate').onclick=()=>{controls.autoRotate=!controls.autoRotate;document.getElementById('rotate').setAttribute('aria-pressed',String(controls.autoRotate));};

// Regia manuale a cue: il conduttore controlla il tempo con la barra spaziatrice.
// Sequenza PROVVISORIA, da sostituire quando sarà approvato il copione.
const cues=[
 {name:'Ospitata TV City',media:'image',src:'../../video-piramide-di-chefren/regia/04-ospitata-tv-city.jpg'},
 {name:'Cantiere ipotetico di Cheope con rampa e portale',media:'image',src:'../../video-piramide-di-chefren/regia/05-cheope-cantiere.png'},
 {name:'Presentazione del modello 3D',view:'fit',face:true,pose:{"position":[57.74694,18.35013,57.86378],"target":[1.55843,5.62305,-17.32522]}},
 {name:'Houdin – Grande Galleria, vista laterale',onlyPrefix:'GG-',includePrefixes:['MECC-GG-PIATTAFORMA-','MECC-GG-MONOLITO-62T'],direction:[.15,.20,1],face:false},
 {name:'Houdin – Soggettiva dall’ingresso',onlyPrefix:'GG-',includePrefixes:['MECC-GG-PIATTAFORMA-','MECC-GG-MONOLITO-62T'],direction:[-.85,.42,.80],face:false,pose:{position:[-1.35,1.04,-.79],target:[15,8.7,-.79]}},
 {name:'Houdin – Carrellata sopra il monolite',onlyPrefix:'GG-',includePrefixes:['MECC-GG-PIATTAFORMA-','MECC-GG-MONOLITO-62T'],direction:[-.85,.42,.80],face:false,pose:{"position":[12.69845,10.93208,-0.79],"target":[27.59462,18.09919,-0.79]}},
 {name:'Passaggio da Houdin alla macchina complessiva',view:'fit',face:true,pose:{"position":[57.74694,18.35013,57.86378],"target":[1.55843,5.62305,-17.32522]}},
 {name:'Cunicolo nord e monolite sul percorso virtuale',onlyPrefix:'NFC-',includePrefixes:['MECC-NFC-GG-PIANO','MECC-NFC-GG-MONOLITO-62T'],direction:[-.45,.22,1],face:true,envelope:false},
 {name:'Soggettiva ingresso del grande portale',onlyPrefix:'NFC-',direction:[-1,.2,.4],face:true,envelope:false,pose:{position:[-56.84,-.49,-.79],target:[-45.84,-.49,-.79]}},
 {name:'Transito dentro il portale – percorso ipotetico',onlyPrefix:'NFC-',includePrefixes:['MECC-NFC-GG-PIANO','MECC-NFC-GG-MONOLITO-62T','GG-','MECC-GG-PIATTAFORMA-','MECC-GG-MONOLITO-62T'],excludeIds:['NFC-FONDO'],direction:[-1,.2,.5],face:false,envelope:false,pose:{position:[-49.84,-.50,-.79],target:[-28,.10,-.79]},duration:2200},
 {name:'Monolite sul percorso di trasferimento',onlyPrefix:'NFC-',includePrefixes:['MECC-NFC-GG-PIANO','MECC-NFC-GG-MONOLITO-62T','GG-','MECC-GG-PIATTAFORMA-','MECC-GG-MONOLITO-62T'],excludeIds:['NFC-FONDO'],direction:[-1,.2,.5],face:false,envelope:false,pose:{position:[-28,.95,-.79],target:[-11,1.15,-.79]},duration:2600},
 {name:'Arrivo all’ingresso della Grande Galleria',onlyPrefix:'NFC-',includePrefixes:['MECC-NFC-GG-PIANO','MECC-NFC-GG-MONOLITO-62T','GG-','MECC-GG-PIATTAFORMA-','MECC-GG-MONOLITO-62T'],excludeIds:['NFC-FONDO'],direction:[-1,.2,.5],face:false,envelope:false,pose:{position:[-5,1.15,-.79],target:[15,8.7,-.79]},duration:2800},
 {name:'Arrivo in cima alla Grande Galleria',onlyPrefix:'GG-',includePrefixes:['MECC-GG-PIATTAFORMA-','MECC-GG-MONOLITO-62T'],direction:[-1,.2,.5],face:false,pose:{position:[38.6,21.22,-.79],target:[42.05,22.1,-.79]},duration:3500},
 {name:'Ritorno alla panoramica dopo il percorso del monolite',view:'fit',face:true,pose:{"position":[57.74694,18.35013,57.86378],"target":[1.55843,5.62305,-17.32522]}},
 {name:'Cunicoli discendente e ascendente',onlyPrefix:'DC-',includePrefixes:['AS-','GG-'],direction:[.10,.18,1],keepContext:true,face:true,hideGround:true},
 {name:'Cunicolo ascendente',onlyPrefix:'AS-',direction:[.15,.20,1],keepContext:true,face:true,hideGround:true},
 {name:'Ritorno alla panoramica dopo i cunicoli',view:'fit',face:true,pose:{"position":[57.74694,18.35013,57.86378],"target":[1.55843,5.62305,-17.32522]}},
 {name:'Confronto con Houdin – Grande Galleria',onlyPrefix:'GG-',direction:[.15,.20,1],face:false},
 {name:'Contrappeso nel cunicolo ascendente',onlyPrefix:'AS-',includePrefixes:['MECC-AS-CASSONE-'],direction:[.15,.28,1],keepContext:true,face:true},
 {name:'Ritorno alla panoramica dopo il contrappeso',view:'fit',face:true,pose:{"position":[57.74694,18.35013,57.86378],"target":[1.55843,5.62305,-17.32522]}},
 {name:'Scheuring – Allineamento Grande Galleria e ascendente',onlyPrefix:'AS-',includePrefixes:['GG-'],direction:[.04,.10,1],keepContext:true,face:true},
 {name:'Scheuring – Cunicolo ascendente e contrappeso',onlyPrefix:'AS-',includePrefixes:['MECC-AS-CASSONE-'],direction:[-.32,.38,1],keepContext:true,face:true},
 {name:'Ritorno alla panoramica dopo Scheuring',view:'fit',face:true,pose:{"position":[57.74694,18.35013,57.86378],"target":[1.55843,5.62305,-17.32522]}},
 {name:'Cassone ad acqua – Pieno',cycleArrow:'down',onlyPrefix:'MECC-AS-CASSONE-',direction:[-.1,.28,1],keepContext:true,face:true},
 {name:'Cassone ad acqua – Vuoto per recupero',cycleArrow:'up',onlyPrefix:'MECC-AS-CASSONE-',direction:[-.1,.28,1],keepContext:true,face:true,hideIds:['MECC-AS-CASSONE-ACQUA']},
 {name:'Ritorno alla panoramica dopo il cassone',view:'fit',face:true,pose:{"position":[57.74694,18.35013,57.86378],"target":[1.55843,5.62305,-17.32522]}},
 {name:'Camera della Regina – recupero del contrappeso',view:'queen',face:true,lock:true},
 {name:'Recupero del cassone vuoto',cycleArrow:'up',onlyPrefix:'MECC-AS-CASSONE-',direction:[-.1,.28,1],keepContext:true,face:true,hideIds:['MECC-AS-CASSONE-ACQUA']},
 {name:'Ritorno alla panoramica dopo il recupero',view:'fit',face:true,pose:{"position":[57.74694,18.35013,57.86378],"target":[1.55843,5.62305,-17.32522]}},
 {name:'Travaso – Cassone pieno in discesa',cycleArrow:'down',onlyPrefix:'MECC-AS-CASSONE-',direction:[-.1,.28,1],keepContext:true,face:true},
 {name:'Travaso – Acqua dal cassone ascendente al discendente',onlyPrefix:'DEMO-TRAVASO-',direction:[.04,.22,1],keepContext:true,face:true,transferDemo:true,hideGround:true},
 {name:'Travaso – Operai all’argano della Regina',view:'queen',face:true,lock:true,hideIds:['MECC-AS-CASSONE-ACQUA']},
 {name:'Ritorno alla panoramica dopo il travaso e recupero',view:'fit',face:true,pose:{"position":[57.74694,18.35013,57.86378],"target":[1.55843,5.62305,-17.32522]}},
 {name:'Incavo Regina – Albero e fermo',onlyPrefix:'QR-',includePrefixes:['MECC-QR-TAMBURO-','MECC-QR-BLOCCO','MECC-QR-LEVA-','MECC-QR-OPERAIO-','MECC-QR-ADDETTO-BLOCCO-'],direction:[-.70,.48,1],keepContext:true,face:true,lock:true},
 {name:'Ritorno alla panoramica dopo l’incavo Regina',view:'fit',face:true,pose:{"position":[57.74694,18.35013,57.86378],"target":[1.55843,5.62305,-17.32522]}},
 {name:'Trasmissione – Percorso completo della fune',onlyPrefix:'AS-',includePrefixes:['GG-','MECC-AS-CASSONE-','MECC-GG-FUNE-TRAZIONE','MECC-GG-PIATTAFORMA-','MECC-GG-MONOLITO-62T'],direction:[.04,.18,1],keepContext:true,face:true},
 {name:'Trasmissione – Passaggio della fune al punto zero',view:'junction',face:true},
 {name:'Trasmissione – Inversione alla carrucola superiore',onlyPrefix:'MECC-GG-RINVIO-',direction:[-.60,.40,1],keepContext:true,face:true},
 {name:'Trasmissione – Slitta e ritorno della fune',onlyPrefix:'MECC-GG-PIATTAFORMA-',includePrefixes:['MECC-GG-MONOLITO-62T'],direction:[.15,.18,1],keepContext:true,face:true},
 {name:'Ritorno alla panoramica dopo la trasmissione',view:'fit',face:true,pose:{"position":[57.74694,18.35013,57.86378],"target":[1.55843,5.62305,-17.32522]}},
 {name:'Grande Galleria e incavi',view:'slots',face:false},
 {name:'Raccordo',view:'junction',face:false},
 {name:'Argano della Regina',view:'queen',face:false,lock:true},
 {name:'Rimozione del fermo',view:'queen',face:false,lock:false},
 {name:'Fermo inserito',view:'queen',face:false,lock:true},
 {name:'Rinvio superiore',view:'summit',face:false},
 {name:'Vista generale finale',view:'fit',face:true,pose:{"position":[57.74694,18.35013,57.86378],"target":[1.55843,5.62305,-17.32522]}}
];
let presentationMode=false,cueIndex=-1,chapterStartIndex=null,chapterWaiting=false;
let overviewMode=false,overviewSnapshot=null,overviewHome=null;

// Indicatori temporanei del senso di corsa: non fanno parte del modello archeologico.
const cycleArrows=new THREE.Group();
scene.add(cycleArrows);
function makeCycleArrow(fromTermodel,toTermodel,color){
 const from=new THREE.Vector3(...fromTermodelPoint(fromTermodel)),to=new THREE.Vector3(...fromTermodelPoint(toTermodel));
 const delta=to.clone().sub(from),length=delta.length(),dir=delta.normalize();
 const arrow=new THREE.Group(),headLength=.85,shaftLength=length-headLength;
 const mat=new THREE.MeshBasicMaterial({color,depthTest:false,depthWrite:false});
 const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,shaftLength,12),mat);
 shaft.position.copy(from.clone().addScaledVector(dir,shaftLength/2));shaft.quaternion.copy(q);shaft.renderOrder=200;
 const head=new THREE.Mesh(new THREE.ConeGeometry(.32,headLength,16),mat);
 head.position.copy(to.clone().addScaledVector(dir,-headLength/2));head.quaternion.copy(q);head.renderOrder=201;
 arrow.add(shaft,head);arrow.visible=false;cycleArrows.add(arrow);return arrow;
}
const cycleTop=[-4.77,-.65,-.92],cycleBottom=[-12.86,-.65,-4.87];
const arrowDown=makeCycleArrow(cycleTop,cycleBottom,0x39c8ff),arrowUp=makeCycleArrow(cycleBottom,cycleTop,0xffc15c);
function setCycleArrow(value){arrowDown.visible=value==='down';arrowUp.visible=value==='up';}

const main=document.querySelector('main');
function stopOrbit(){
 controls.autoRotate=false;document.getElementById('rotate').setAttribute('aria-pressed','false');
}
const mediaStage=document.getElementById('mediaStage');
function setMedia(cue){
 for(const video of mediaStage.querySelectorAll('video')){video.pause();video.removeAttribute('src');video.load();}
 mediaStage.replaceChildren();mediaStage.hidden=!cue;mediaStage.setAttribute('aria-hidden',String(!cue));
 if(!cue)return;
 if(cue.media==='image'){const img=document.createElement('img');img.src=cue.src;img.alt=cue.name||'';mediaStage.append(img);}
 else if(cue.media==='video'){
  const video=document.createElement('video');video.src=cue.src;video.playsInline=true;video.muted=cue.muted!==false;video.loop=!!cue.loop;video.autoplay=true;video.controls=false;mediaStage.append(video);video.play().catch(()=>{});
 }
}
function fitCueObjects(direction,prefix,includePrefixes=[],excludeIds=[],keepContext=false){
 const box=new THREE.Box3();
 for(const group of [modelGroup,edgeGroup])for(const obj of group.children){
  const id=obj.userData.id||obj.userData.filter?.id||'';
  const selected=(id.startsWith(prefix)||includePrefixes.some(p=>id.startsWith(p)))&&!excludeIds.includes(id);
  if(!keepContext)obj.visible=selected;
  if(group===modelGroup&&selected)box.union(new THREE.Box3().setFromObject(obj));
 }
 if(box.isEmpty())return;
 const target=box.getCenter(new THREE.Vector3()),D=new THREE.Vector3(...direction).normalize(),right=new THREE.Vector3(0,1,0).cross(D).normalize(),up=D.clone().cross(right).normalize();
 const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2),tanH=tanV*Math.max(camera.aspect,.1);let distance=0;
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
  const v=new THREE.Vector3(x,y,z).sub(target);
  distance=Math.max(distance,v.dot(D)+1.08*Math.max(Math.abs(v.dot(right))/tanH,Math.abs(v.dot(up))/tanV));
 }
 camera.up.set(0,1,0);controls.target.copy(target);camera.position.copy(target.clone().add(D.multiplyScalar(Math.max(distance,1))));camera.near=.01;camera.updateProjectionMatrix();controls.update();
}
// Regola editoriale: i cambi di inquadratura 3D sono fluidi, non scatti.
let cueTransition=null;
function cancelCueTransition(){
 if(!cueTransition)return;
 controls.enabled=true;controls.enableDamping=true;cueTransition=null;
}
function startCueTransition(fromPosition,fromTarget,duration=1500){
 const toPosition=camera.position.clone(),toTarget=controls.target.clone();
 const a=fromPosition.clone().sub(fromTarget),b=toPosition.clone().sub(toTarget);
 const aLength=a.length(),bLength=b.length();
 if(aLength<.01||bLength<.01)return;
 if(fromPosition.distanceTo(toPosition)<.001&&fromTarget.distanceTo(toTarget)<.001)return;
 const direction=a.normalize(),rotation=new THREE.Quaternion().setFromUnitVectors(direction,b.normalize());
 cueTransition={start:performance.now(),duration,fromTarget,toTarget,direction,rotation,aLength,bLength,toPosition};
 controls.enableDamping=false;controls.enabled=false;
 controls.target.copy(fromTarget);camera.position.copy(fromPosition);controls.update();
}
function updateCueTransition(){
 if(!cueTransition)return;
 const tr=cueTransition,u=Math.min(1,(performance.now()-tr.start)/tr.duration),s=u*u*(3-2*u);
 controls.target.lerpVectors(tr.fromTarget,tr.toTarget,s);
 const rot=new THREE.Quaternion().slerp(tr.rotation,s);
 const direction=tr.direction.clone().applyQuaternion(rot);
 const length=Math.exp(THREE.MathUtils.lerp(Math.log(tr.aLength),Math.log(tr.bLength),s));
 camera.position.copy(controls.target).addScaledVector(direction,length);
 if(u>=1){controls.target.copy(tr.toTarget);camera.position.copy(tr.toPosition);cancelCueTransition();}
}
function applyCue(index){
 if(index<0||index>=cues.length)return;
 const was3D=cueIndex>=0&&!cues[cueIndex].media&&mediaStage.hidden&&presentationMode;
 const fromPosition=camera.position.clone(),fromTarget=controls.target.clone();
 cancelCueTransition();
 cueIndex=index;
 const cue=cues[index];
 setCycleArrow(cue.cycleArrow);
 stopOrbit();
 document.body.dataset.cue=String(index+1);
 document.body.dataset.cueName=cue.name;
 if(cue.media){setMedia(cue);return;}
 setMedia(null);restoreAll();
 if(typeof cue.face==='boolean')setFace(cue.face);
 if(typeof cue.lock==='boolean')setLock(cue.lock);
 if(cue.onlyPrefix)fitCueObjects(cue.direction,cue.onlyPrefix,cue.includePrefixes,cue.excludeIds,cue.keepContext);
 else if(cue.view)document.getElementById(cue.view)?.click();
 if(typeof cue.envelope==='boolean')setEnvelope(cue.envelope);
 if(typeof cue.face==='boolean')setFace(cue.face);
 if(typeof cue.lock==='boolean')setLock(cue.lock);
 if(cue.pose){
  camera.up.set(0,1,0);camera.position.set(...cue.pose.position);controls.target.set(...cue.pose.target);
  camera.near=.01;camera.updateProjectionMatrix();controls.update();
 }
 if(cue.hideIds)for(const group of [modelGroup,edgeGroup])for(const mesh of group.children){const id=mesh.userData.id||mesh.userData.filter?.id||'';if(cue.hideIds.includes(id))mesh.visible=false;}
 if(cue.transferDemo)setTransferDemo(true);
 if(cue.hideGround&&floor)floor.visible=false;
 if(was3D)startCueTransition(fromPosition,fromTarget,cue.duration||1500);
 // Nessun testo sovrapposto nella registrazione.
 document.body.dataset.cue=String(index+1);
 document.body.dataset.cueName=cue.name;
}
function setOverview(value){
 if(value){
  if(!currentData||overviewMode)return;
  cancelCueTransition();
  const groups=[modelGroup,edgeGroup,subterraneanGroup,axisStudyGroup,kingStudyGroup,constructionPhase1Group,constructionSectionGroup,constructionPhase3Group];
  overviewSnapshot={objects:groups.flatMap(g=>[g,...g.children]).map(o=>[o,o.visible]),position:camera.position.clone(),target:controls.target.clone(),up:camera.up.clone(),near:camera.near,autoRotate:controls.autoRotate,floorVisible:floor?.visible,phase:constructionPhase,face:faceVisible,lock:lockVisible,envelope:envelopeVisible,chapterStartIndex,chapterWaiting};
  overviewMode=true;stopOrbit();setMedia(null);setCycleArrow(null);
  restoreAll();setLock(true);setFace(true);setEnvelope(true);
  setAxisStudy(true);setKingStudy(true);
  constructionPhase1Group.visible=true;constructionSectionGroup.visible=true;constructionPhase3Group.visible=true;
  // La fase 2 mostra deposito/foro ampio; della fase 3 si sovrappongono soltanto i raccordi e il piramidion.
  for(const o of constructionPhase3Group.children)o.visible=!o.userData.skipOverview;
  if(floor)floor.visible=false;
  main.classList.add('presentation','overview');resize();
  const box=new THREE.Box3();
  for(const g of groups.filter(g=>g!==edgeGroup))for(const o of g.children)if(g.visible&&o.visible)box.union(new THREE.Box3().setFromObject(o));
  if(!box.isEmpty()){
   const target=box.getCenter(new THREE.Vector3()),D=new THREE.Vector3(1.2,.38,1.25).normalize(),right=new THREE.Vector3(0,1,0).cross(D).normalize(),up=D.clone().cross(right).normalize();
   const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2),tanH=tanV*Math.max(camera.aspect,.1);let distance=0;
   for(const g of groups.filter(g=>g!==edgeGroup))for(const o of g.children){if(!g.visible||!o.visible)continue;const b=new THREE.Box3().setFromObject(o);if(b.isEmpty())continue;
    for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const v=new THREE.Vector3(x,y,z).sub(target);distance=Math.max(distance,v.dot(D)+1.08*Math.max(Math.abs(v.dot(right))/tanH,Math.abs(v.dot(up))/tanV));}
   }
   camera.up.set(0,1,0);controls.target.copy(target);camera.position.copy(target.clone().addScaledVector(D,distance));camera.near=.01;camera.updateProjectionMatrix();controls.update();
  }
  overviewHome={position:camera.position.clone(),target:controls.target.clone()};
  document.activeElement?.blur();renderer.domElement.tabIndex=0;renderer.domElement.focus({preventScroll:true});
 }else if(overviewMode){
  const s=overviewSnapshot;cancelCueTransition();overviewMode=false;overviewSnapshot=null;overviewHome=null;main.classList.remove('presentation','overview');resize();
  if(s){setConstructionStudy(s.phase!==0,s.phase||2);setLock(s.lock);setFace(s.face);setEnvelope(s.envelope);for(const [o,visible] of s.objects)o.visible=visible;
   if(floor)floor.visible=s.floorVisible;controls.target.copy(s.target);camera.position.copy(s.position);camera.up.copy(s.up);camera.near=s.near;camera.updateProjectionMatrix();controls.autoRotate=s.autoRotate;document.getElementById('rotate')?.setAttribute('aria-pressed',String(s.autoRotate));controls.update();chapterStartIndex=s.chapterStartIndex;chapterWaiting=s.chapterWaiting;}
  document.getElementById('overview')?.focus({preventScroll:true});
 }
}
document.getElementById('overview').onclick=()=>setOverview(true);
function focusOverview(name){
 if(!overviewMode||!currentData)return;
 cancelCueTransition();const fromPosition=camera.position.clone(),fromTarget=controls.target.clone();
 const m=currentData.metadata;
 const zones={
  subterranean:[[[m.subterraneanStudy.northPassage.startXYZ[0]-1,m.subterraneanStudy.chamber.westYS-1,m.subterraneanStudy.chamber.eastFloorZ-4],[m.subterraneanStudy.blindPassage.endX+1,m.subterraneanStudy.chamber.eastYN+1,m.subterraneanStudy.chamber.roofZ+1]],[.16,.60,1]],
  nfc:[[[-56,-2,-5],[-15,4,5]],[-.46,.30,1]],
  queen:[[[m.queenChamber.northEastXYZ[0]-2,-5.7,-2],[m.queenChamber.northEastXYZ[0]+7,2.4,6.6]],[-.7,.48,1]],
  king:[[[33,-10.8,16],[55.2,3.8,28]],[-.60,.55,1]],
  zsite:[[[30,-19,35],[69,13,44]],[.25,.84,1]],
  junction:[[[-43,-5.5,-25],[29,5.5,12]],[.10,.28,1]],
  zero:[[[-3.4,-2.0,-6.1],[1.0,1.8,2.1]],[-.73,.44,1]]
 };
 if(name==='home'&&overviewHome){camera.position.copy(overviewHome.position);controls.target.copy(overviewHome.target);controls.update();}
 else if(zones[name]){
  const [corners,dir]=zones[name],bb=new THREE.Box3();
  for(const p of corners)bb.expandByPoint(new THREE.Vector3(...fromTermodelPoint(p)));
  const target=bb.getCenter(new THREE.Vector3()),D=new THREE.Vector3(...dir).normalize(),right=new THREE.Vector3(0,1,0).cross(D).normalize(),up=D.clone().cross(right).normalize();
  const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2),tanH=tanV*Math.max(camera.aspect,.1);let distance=0;
  for(const x of [bb.min.x,bb.max.x])for(const y of [bb.min.y,bb.max.y])for(const z of [bb.min.z,bb.max.z]){const v=new THREE.Vector3(x,y,z).sub(target);distance=Math.max(distance,v.dot(D)+1.08*Math.max(Math.abs(v.dot(right))/tanH,Math.abs(v.dot(up))/tanV));}
  camera.up.set(0,1,0);controls.target.copy(target);camera.position.copy(target.clone().addScaledVector(D,distance));camera.updateProjectionMatrix();controls.update();
 }
 startCueTransition(fromPosition,fromTarget,1400);
 document.activeElement?.blur();renderer.domElement.focus({preventScroll:true});
}
for(const button of document.querySelectorAll('#overviewBar button[data-overview]'))button.onclick=()=>focusOverview(button.dataset.overview);
function setPresentation(value,startIndex=0){
 chapterStartIndex=null;chapterWaiting=false;setSubterranean(true);setConstructionStudy(false);cancelCueTransition();presentationMode=value;if(floor){floor.material.transparent=!value;floor.material.opacity=value?1:.18;floor.material.depthWrite=!!value;floor.material.needsUpdate=true;}main.classList.toggle('presentation',value);resize();
 if(value){document.activeElement?.blur();applyCue(startIndex);renderer.domElement.tabIndex=0;renderer.domElement.focus({preventScroll:true});}
 else{if(cues[cueIndex]?.transferDemo)restoreAll();setCycleArrow(null);setMedia(null);document.getElementById('presentation')?.focus({preventScroll:true});}
}
document.getElementById('presentation').onclick=()=>setPresentation(true);
const referenceCueIndex=cues.findIndex(cue=>cue.name==='Presentazione del modello 3D');
for(const button of document.querySelectorAll('#chapters button[data-chapter]')){
 const index=cues.findIndex(cue=>cue.name===button.dataset.chapter);
 button.onclick=()=>{
  if(index<0||referenceCueIndex<0||status.dataset.ready!=='true')return;
  setPresentation(true,referenceCueIndex);
  chapterStartIndex=index;chapterWaiting=true;
 };
 if(index<0||referenceCueIndex<0)console.error('Capitolo non disponibile:',button.dataset.chapter);
}
window.addEventListener('keydown',event=>{
 if(overviewMode){if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setOverview(false);}return;}
 if(!presentationMode)return;
 if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setPresentation(false);return;}
 if(event.code==='Space'||event.key==='ArrowRight'){
  event.preventDefault();event.stopPropagation();if(!event.repeat){if(chapterWaiting){chapterWaiting=false;applyCue(chapterStartIndex);}else applyCue(cueIndex+1);}return;
 }
 if(event.key==='ArrowLeft'||event.key==='Backspace'){
  event.preventDefault();event.stopPropagation();if(!event.repeat){if(chapterWaiting)return;if(chapterStartIndex!==null&&cueIndex===chapterStartIndex){applyCue(referenceCueIndex);chapterWaiting=true;}else applyCue(cueIndex-1);}
 }
},true);

// Modello funzionale: catena ipotetica permanente al Punto zero, distinta dal rilievo.
{
 const people=new THREE.Group();people.name='Erodoto - ipotesi passaggio acqua';people.visible=false;scene.add(people);
 const skin=new THREE.MeshStandardMaterial({color:0xb97946,roughness:.88}),cloth=new THREE.MeshStandardMaterial({color:0xe9dbc0,roughness:1}),hair=new THREE.MeshStandardMaterial({color:0x49332b}),wood=new THREE.MeshStandardMaterial({color:0x80502b,roughness:.85}),water=new THREE.MeshStandardMaterial({color:0x32bde9,roughness:.25,transparent:true,opacity:.85});
 const vec=p=>new THREE.Vector3(...fromTermodelPoint(p));
 function ball(p,r,mat,s=[1,1,1]){
  const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,8),mat);m.position.copy(vec(p));m.scale.set(s[0],s[2],s[1]);people.add(m);return m;
 }
 function limb(a,b,r,mat){
  const A=vec(a),B=vec(b),d=B.clone().sub(A),n=d.length();if(n<.001)return;
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r*.88,r,n,9),mat);m.position.copy(A.clone().add(B).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());people.add(m);
 }
 function bucket(p,tilt=0,axis='x'){
  const group=new THREE.Group();group.position.copy(vec(p));group.rotation[axis]=tilt;
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.13,.095,.23,12,1,true),wood);group.add(b);
  const base=new THREE.Mesh(new THREE.CircleGeometry(.098,12),wood);base.rotation.x=-Math.PI/2;base.position.y=-.114;group.add(base);
  const surface=new THREE.Mesh(new THREE.CircleGeometry(.122,12),water);surface.rotation.x=-Math.PI/2;surface.position.y=.075;group.add(surface);
  const h=new THREE.Mesh(new THREE.TorusGeometry(.117,.012,5,12,Math.PI),wood);h.position.y=.105;group.add(h);
  people.add(group);
 }
 // h è l'altezza della posa (accosciata nei passaggi bassi), non la statura anagrafica.
 function figure(x,y,z,h,hand1,hand2,stance='shaft'){
  const P=(u,v,w)=>[x+u,y+v,z+w*h];
  const hip=P(0,0,.53),shoulder=P(0,0,.77),head=P(0,0,.92);
  limb(hip,shoulder,.14,skin);ball(head,.105,skin,[1,1,1]);ball(P(0,0,.965),.109,hair,[1,1,.65]);
  const skirt=new THREE.Mesh(new THREE.CylinderGeometry(.135,.19,.28*h,12),cloth);skirt.position.copy(vec(P(0,0,.46)));people.add(skirt);
  for(const sign of [-1,1]){
   const hipSide=P(sign*.08,0,.43),knee=stance==='shaft'?P(sign*.22,0,.22):P(sign*.11,.15,.23),foot=stance==='shaft'?P(sign*.28,0,.06):P(sign*.11,-.03,.04);
   limb(hipSide,knee,.057,skin);limb(knee,foot,.048,skin);ball(foot,.055,skin,[1,1.3,.55]);
  }
  for(const [sign,hand] of [[-1,hand1],[1,hand2]]){
   const sh=P(sign*.135,0,.76),el=[(sh[0]+hand[0])/2,(sh[1]+hand[1])/2,(sh[2]+hand[2])/2-.06];
   limb(sh,el,.044,skin);limb(el,hand,.038,skin);ball(hand,.047,skin);
  }
 }
 function buildPeople(){
  if(people.children.length)return;
  // Catena all'imbocco del pozzo verticale: sezione 0,71 m, figure aderenti e recipienti piccoli.
  for(const z of [-5.95,-4.18,-2.41]){
   figure(.029,-1.51,z,1.55,[-.10,-1.51,z+1.62],[.16,-1.51,z+.27]);bucket([-.10,-1.49,z+1.70]);
  }
  // Operatore accovacciato nel raccordo basso del pozzo, altri sulla banchina e presso l'ascendente.
  figure(.029,-.82,-.66,.57,[-.10,-1.19,-.20],[.14,-.43,-.23],'crouch');bucket([.02,-.40,-.22]);
  figure(.75,.00,.72,1.22,[.44,.05,.80],[.04,.10,.46],'crouch');bucket([.10,.10,.54]);
  figure(-.72,.79,-.43,1.06,[-.36,.40,.25],[-1.28,.77,.24],'crouch');bucket([-1.22,.78,.28]);
  figure(-1.78,.79,-.87,.88,[-1.98,.59,-.11],[-2.40,.79,.07],'crouch');bucket([-2.43,.79,.14],-.85,'z');
  // Filo d'acqua schematico verso la testata a monte del cassone, scoperto solo in questa vista.
  limb([-2.51,.79,.09],[-2.76,.79,-.19],.027,water);
 }
 // Ricava una piccola apertura di riempimento alla testata alta: la copertura resta presente sul resto del cassone.
 function cutFillingOpening(){
  const id='MECC-AS-CASSONE-COPERCHIO',mesh=modelGroup.children.find(o=>(o.userData.id||o.userData.filter?.id)===id);
  if(!mesh||mesh.userData.fillingOpening)return;
  const g=mesh.geometry,attr=g.getAttribute('position'),angle=THREE.MathUtils.degToRad(currentData.metadata.inclinationDeg||26.05),axis=new THREE.Vector3(Math.cos(angle),Math.sin(angle),0),q=new THREE.Vector3();
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<attr.count;i++){q.fromBufferAttribute(attr,i);const t=q.dot(axis);lo=Math.min(lo,t);hi=Math.max(hi,t);}
  if(hi-lo<.65)return;
  const opening=.60,scale=(hi-lo-opening)/(hi-lo);
  for(let i=0;i<attr.count;i++){q.fromBufferAttribute(attr,i);const t=q.dot(axis);q.addScaledVector(axis,(t-lo)*(scale-1));attr.setXYZ(i,q.x,q.y,q.z);}
  attr.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();mesh.userData.fillingOpening=true;
  const edge=edgeGroup.children.find(o=>(o.userData.id||o.userData.filter?.id)===id);
  if(edge){edge.geometry.dispose();edge.geometry=new THREE.EdgesGeometry(g,20);}
 }
 window.initializeWaterWorkers=function(){buildPeople();people.visible=true;cutFillingOpening();};
 window.erodotoWaterStudy=function(on){
  window.initializeWaterWorkers();
  if(on){cancelCueTransition();const fromPosition=camera.position.clone(),fromTarget=controls.target.clone();stopOrbit();const target=vec([-.85,-.35,-1.55]);controls.target.copy(target);camera.up.set(0,1,0);camera.position.copy(target.clone().add(new THREE.Vector3(-7.3,4.4,8.5)));camera.near=.005;camera.updateProjectionMatrix();controls.update();startCueTransition(fromPosition,fromTarget,1400);}
 };

}

controls.autoRotateSpeed=1.6;
renderer.setAnimationLoop(()=>{updateCueTransition();controls.update();renderer.render(scene,camera);});
try {
  const response=await fetch('./TermodelWebModel.json',{cache:'no-store'});
  if(!response.ok)throw new Error('HTTP '+response.status);
  renderModelData(await response.json());
  window.initializeWaterWorkers?.();
} catch(error){status.textContent='Errore: '+error.message;console.error(error);}
