// How the things in public/hero were drawn: 3D models rendered with three.js (0.170) in a browser. The site itself never runs this.
// Kept so they can be recoloured or changed later.
import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";
const C={cherry:"#c4122f",butter:"#ffdf6b",pink:"#f79ac0",blue:"#8fb4f0",cream:"#fff6e6",choc:"#5a3424",leaf:"#4f8f3a",gold:"#f0c060",silver:"#e9ebf2"};
const mat=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.5,...o});
const chrome=()=>mat(C.silver,{metalness:1,roughness:.16}), gold=()=>mat(C.gold,{metalness:1,roughness:.2});
const M=(g,m,p=[0,0,0],r=[0,0,0],s=1)=>{const x=new T.Mesh(g,m);x.position.set(...p);x.rotation.set(...r);Array.isArray(s)?x.scale.set(...s):x.scale.setScalar(s);x.castShadow=x.receiveShadow=true;return x};
const box=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,6,r);
const cyl=(r,h,r2=r)=>{const g=new T.CylinderGeometry(r,r2,h,96);g.rotateX(Math.PI/2);return g};
const ext=(s,d,b=.015)=>new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:5,curveSegments:48});
const poly=(pts)=>new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
const heart=(k=1)=>{const s=new T.Shape();s.moveTo(0,-.9*k);s.bezierCurveTo(-1.5*k,.05*k,-.9*k,1.15*k,0,.42*k);s.bezierCurveTo(.9*k,1.15*k,1.5*k,.05*k,0,-.9*k);return s};
const star=(k=1,n=5,i=.52)=>{const p=[];for(let a=0;a<n*2;a++){const r=a%2?i*k:k,t=Math.PI/2+a*Math.PI/n;p.push(new T.Vector3(Math.cos(t)*r,Math.sin(t)*r))}const c=new T.CatmullRomCurve3(p,true,"catmullrom",.35);return new T.Shape(c.getPoints(120).map(v=>new T.Vector2(v.x,v.y)))};
const rrect=(w,h,r)=>{const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s};
const tex=(w,h,draw)=>{const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t};
const tube=(pts,r,m)=>M(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),200,r,16),m);
const decal=(t,w,h,p,r=[0,0,0],o={})=>{const m=M(new T.PlaneGeometry(w,h),mat("#fff",{map:t,transparent:true,roughness:.6,...o}),p,r);m.castShadow=false;return m};
const G=(...k)=>{const g=new T.Group();k.flat().forEach(x=>g.add(x));return g};
const sticker=(sh,shOut,c,p,rot)=>{const g=G(M(ext(shOut,.012,.006),mat("#fff",{roughness:.35})),M(ext(sh,.012,.008),mat(c,{roughness:.25,clearcoat:1}),[0,0,.02]));g.position.set(...p);g.rotation.z=rot;return g};
const paperNoise=(x,w,h,a=.05)=>{for(let i=0;i<w*h/90;i++){x.fillStyle=`rgba(90,52,36,${Math.random()*a})`;x.fillRect(Math.random()*w,Math.random()*h,2,2)}};

export const objects={
camera(){
 const z=.36,g=G(M(box(2.9,1.75,.7,.2),mat(C.pink,{metalness:.45,roughness:.3,clearcoat:.7,clearcoatRoughness:.15})));
 g.add(M(box(2.94,.09,.74,.04),chrome(),[0,.52,0]));
 const L=[.62,-.12];
 g.add(M(cyl(.74,.12),chrome(),[...L,z+.03]),M(cyl(.66,.3,.7),mat("#d9dbe6",{metalness:1,roughness:.28}),[...L,z+.14]),M(new T.TorusGeometry(.6,.05,24,96),chrome(),[...L,z+.3]),M(cyl(.54,.05),mat("#17151b",{roughness:.4}),[...L,z+.29]));
 for(const[r,c]of[[.46,"#2b2833"],[.37,"#121118"],[.28,"#2d2a38"]])g.add(M(new T.TorusGeometry(r,.028,16,96),mat(c,{metalness:.7,roughness:.3}),[...L,z+.32]));
 g.add(M(new T.SphereGeometry(.42,64,32,0,Math.PI*2,0,Math.PI/2),mat("#1a2350",{metalness:.3,roughness:.03,clearcoat:1,iridescence:1,iridescenceIOR:1.8}),[...L,z+.3],[Math.PI/2,0,0],[1,.32,1]));
 const t=tex(700,700,(x)=>{x.translate(350,350);x.fillStyle="#fff";x.font="600 44px 'Instrument Sans'";x.textAlign="center";[..."VOW LENS  ·  DREAMS IN FOCUS  · "].forEach((c,i,a)=>{x.save();x.rotate(i/a.length*Math.PI*2);x.fillText(c,0,-292);x.restore()})});
 g.add(decal(t,1.24,1.24,[...L,z+.325]));
 g.add(M(box(.62,.26,.1,.05),chrome(),[-.52,.67-.02,z-.02]),M(box(.53,.18,.1,.04),mat("#fffdf2",{roughness:.12,clearcoat:1,emissive:"#fff4cf",emissiveIntensity:.25}),[-.52,.65,z+.01]));
 for(let i=0;i<9;i++)g.add(M(box(.012,.17,.02,.005),mat("#d8d4cc"),[-.74+i*.055,.65,z+.062]));
 g.add(M(cyl(.075,.06),mat("#141318",{roughness:.1,clearcoat:1}),[.05,.66,z]),M(new T.TorusGeometry(.085,.018,12,48),chrome(),[.05,.66,z+.03]));
 const b=M(new T.CylinderGeometry(.24,.26,.14,64),chrome(),[-.85,.92,0]);g.add(b,M(new T.CylinderGeometry(.17,.17,.08,64),mat(C.cherry,{roughness:.2,clearcoat:1}),[-.85,1.0,0]));
 g.add(sticker(heart(.27),heart(.34),C.cherry,[-1.02,.08,z],-.2),sticker(star(.27),star(.35),C.butter,[-.42,-.02,z],.25),sticker(heart(.13),heart(.18),C.blue,[-.62,-.46,z],.3),sticker(star(.12),star(.17),"#fff0a8",[1.3,.72-.02,z-.02],.2));
 g.add(decal(tex(600,160,(x)=>{x.fillStyle="#7c2447";x.font="italic 700 104px 'Bodoni Moda'";x.fillText("vow",8,100);x.font="600 30px 'Instrument Sans'";x.fillText("10.2 MEGA DREAMS",220,98)}),.98,.26,[-.86,-.66,z]));
 const cord=[[-1.45,.55,.1],[-1.72,.5,.15],[-1.86,.1,.18],[-1.84,-.45,.18],[-1.8,-.95,.18]];g.add(tube(cord,.018,mat(C.choc)));
 [[.2,-1.79,.33,"pearl"],[.17,-1.86,.02,C.pink],[.19,-1.85,-.3,C.blue],[.15,-1.83,-.6,"pearl"]].forEach(([r,x,y,c])=>g.add(M(new T.SphereGeometry(r*.8,48,32),c==="pearl"?mat("#fff8f0",{roughness:.18,clearcoat:1,iridescence:.7}):mat(c,{roughness:.1,clearcoat:1,transmission:.3,thickness:.5}),[x,y,.18])));
 g.add(M(ext(star(.24),.1,.05),mat(C.butter,{roughness:.15,clearcoat:1}),[-1.8,-1.05,.12],[0,0,.15]));
 g.rotation.set(-.22,.3,.1);return g},

envelope(){
 const p=mat("#ff9fc6",{roughness:.62,side:2}),p2=mat("#ffb7d5",{roughness:.62,side:2}),p3=mat("#f585b4",{roughness:.7,side:2});
 const w=1.35,h=.92,g=G();
 g.add(M(ext(poly([[-w,-h],[w,-h],[w,h],[-w,h]]),.01,.012),p3,[0,0,-.06]));
 const flap=M(ext(poly([[-w,0],[w,0],[.14,1.12],[0,1.2],[-.14,1.12]]),.008,.012),p,[0,h,-.07],[-.22,0,0]);g.add(flap);
 const t=tex(1200,1300,(x,W,H)=>{x.fillStyle="#fffaf0";x.fillRect(0,0,W,H);paperNoise(x,W,H,.05);x.fillStyle="#c4122f";x.font="600 150px Caveat";x.fillText("dear future me,",110,230);x.fillStyle="#5a3424";x.font="500 104px Caveat";["we did the thing.","all of it. told you","it would be cute."].forEach((s,i)=>x.fillText(s,110,400+i*125))});
 const lg=new T.PlaneGeometry(2.2,2.38,30,30),a=lg.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i);a.setZ(i,.05*Math.sin(x*1.4)+.05*Math.max(0,y)**2)}lg.computeVertexNormals();
 g.add(M(lg,mat("#fff",{map:t,side:2,roughness:.8}),[.02,.86,.03],[-.03,0,-.09]));
 g.add(M(ext(poly([[-w,-h],[-w,h],[-.05,-.06],[.02,-.2]]),.008,.012),p2,[0,0,.1]),M(ext(poly([[w,-h],[w,h],[.05,-.06],[-.02,-.2]]),.008,.012),p2,[0,0,.1]));
 g.add(M(ext(poly([[-w,-h],[w,-h],[.16,.02],[0,.12],[-.16,.02]]),.01,.014),p,[0,0,.135]));
 g.add(M(ext(heart(.27),.06,.05),mat(C.cherry,{roughness:.25,clearcoat:.9}),[0,-.08,.17],[0,0,.08]));
 g.rotation.set(-.12,-.24,.12);return g},

journal(){
 const g=G(M(box(1.95,2.6,.07,.03),mat("#9c0c24",{roughness:.5}),[0,0,-.2]),M(box(1.84,2.48,.3,.03),mat("#fff3dc",{roughness:.9}),[.02,0,0]));
 for(let i=0;i<9;i++)g.add(M(box(1.86,2.5,.008,.003),mat(i%2?"#f1dfc0":"#fffaf0"),[.03,0,-.14+i*.034]));
 const cov=mat(C.cherry,{roughness:.36,clearcoat:.5,clearcoatRoughness:.3});g.add(M(box(1.95,2.6,.07,.03),cov,[0,0,.2]));
 for(let i=0;i<13;i++){const y=1.12-i*.187;for(const d of[-.022,.022])g.add(M(new T.TorusGeometry(.25,.021,16,64),chrome(),[-.93,y+d,0],[Math.PI/2,0,0],[1,1.15,1]));g.add(M(cyl(.045,.02),mat("#4b0712"),[-.77,y,.232]))}
 [["#ffdf6b",.75],["#f79ac0",.35],["#8fb4f0",-.05],["#a7d08c",-.45]].forEach(([c,y])=>g.add(M(box(.3,.32,.03,.012),mat(c),[1.04,y,.06])));
 const t=tex(900,900,(x,W)=>{x.textAlign="center";x.fillStyle="#c4122f";x.font="500 300px 'Bodoni Moda'";x.fillText("2026",W/2,450);x.font="600 100px Caveat";x.fillStyle="#5a3424";x.fillText("what really happened",W/2,650)});
 g.add(M(ext(rrect(1.24,1.0,.12),.012,.012),mat(C.cream,{roughness:.6}),[.12,.42,.235]),decal(t,1.2,1.2,[.12,.38,.265]));
 g.add(sticker(star(.24),star(.31),C.butter,[.62,-.72,.24],.2),sticker(heart(.17),heart(.23),C.pink,[-.2,-.82,.24],-.25));
 g.rotation.set(-.2,.36,-.13);return g},

note(){
 const g=G(),y=mat("#ffe06a",{roughness:.85,side:2});
 for(let i=0;i<9;i++)g.add(M(box(2,2,.018,.006),mat(i%2?"#f6d155":"#ffe06a",{roughness:.9}),[(i%3-1)*.007,0,-.2+i*.021],[0,0,(i%3-1)*.004]));
 const t=tex(1100,1100,(x,W,H)=>{const q=x.createLinearGradient(0,0,W,H);q.addColorStop(0,"#ffe677");q.addColorStop(1,"#ffd956");x.fillStyle=q;x.fillRect(0,0,W,H);paperNoise(x,W,H,.04);x.fillStyle="#5a3424";x.font="600 190px Caveat";x.fillText("to do:",120,430);x.font="600 172px Caveat";x.fillText("everything I",120,630);x.fillText("dream about",120,800)});
 const p=new T.PlaneGeometry(2,2,60,60),a=p.attributes.position;for(let i=0;i<a.count;i++){const u=a.getX(i),v=a.getY(i),d=Math.max(0,(u-v)/2-.15);a.setZ(i,.62*d*d+.05*Math.max(0,-v)**2);a.setX(i,u-.16*d*d)}p.computeVertexNormals();
 g.add(M(p,mat("#fff",{map:t,roughness:.85,side:2}),[0,0,.0]));
 const pin=mat(C.cherry,{roughness:.12,clearcoat:1});
 const n=G(M(new T.CylinderGeometry(.21,.24,.09,64),pin,[0,0,0]),M(new T.CylinderGeometry(.1,.17,.32,64),pin,[0,.2,0]),M(new T.CylinderGeometry(.21,.15,.1,64),pin,[0,.4,0]),M(new T.SphereGeometry(.21,48,24,0,7,0,Math.PI/2),pin,[0,.445,0],[0,0,0],[1,.3,1]),M(new T.CylinderGeometry(.016,.01,.3,16),chrome(),[0,-.15,0]));
 n.position.set(.05,.78,.16);n.rotation.set(1.05,0,-.35);g.add(n);g.rotation.set(-.16,-.2,-.1);return g},

dish(){
 const N=240,R=60,g=G(),geo=new T.BufferGeometry(),v=[],c=[],ix=[];const col=new T.Color();
 const prof=(q)=>q<.55?.0:.62*((q-.55)/.45)**1.7;
 const side=(off,flip)=>{const st=v.length/3;for(let i=0;i<=R;i++)for(let j=0;j<=N;j++){const q=i/R,a=j/N*Math.PI*2,k=1+.06*q**3*Math.cos(a*12),r=q*1.45*k+off*.35*q;v.push(Math.cos(a)*r,Math.sin(a)*r*.9,prof(q)-off+.045*q**6*Math.cos(a*12));
  col.set("#fffaf0");if(!flip){if(q>.965)col.set(C.cherry);else if(q>.66&&q<.93&&Math.cos(a*24)>.0)col.set("#ffb3d1")}c.push(col.r,col.g,col.b)}
  for(let i=0;i<R;i++)for(let j=0;j<N;j++){const p=st+i*(N+1)+j,q=p+N+1;flip?ix.push(p,q,p+1,q,q+1,p+1):ix.push(p,p+1,q,q,p+1,q+1)}};
 side(0,false);side(.09,true);geo.setAttribute("position",new T.Float32BufferAttribute(v,3));geo.setAttribute("color",new T.Float32BufferAttribute(c,3));geo.setIndex(ix);geo.computeVertexNormals();
 g.add(M(geo,mat("#fff",{vertexColors:true,side:2,roughness:.14,clearcoat:1})));
 const pearl=()=>mat("#fff6ee",{roughness:.16,clearcoat:1,iridescence:.8});
 g.add(M(new T.TorusGeometry(.3,.055,24,96),gold(),[-.42,.22,.12],[.35,.15,0]),M(new T.OctahedronGeometry(.17,2),mat("#ff5c93",{roughness:.03,clearcoat:1,metalness:.1,flatShading:true}),[-.33,.52,.24]),M(new T.TorusGeometry(.26,.04,24,96),gold(),[-.02,.42,.1],[-.2,.3,0]),M(new T.IcosahedronGeometry(.13,1),mat("#7fb0ff",{roughness:.03,clearcoat:1,flatShading:true}),[.17,.6,.18]));
 const pts=[];for(let i=0;i<26;i++){const a=i/26*Math.PI*2;pts.push([.3+.48*Math.cos(a)+.05*Math.sin(3*a),-.28+.32*Math.sin(a),.09])}pts.forEach(p=>g.add(M(new T.SphereGeometry(.062,32,24),pearl(),p)));
 g.add(M(ext(heart(.23),.07,.05),gold(),[.28,-.3,.04],[0,0,.25]),M(new T.SphereGeometry(.13,48,32),pearl(),[-.52,-.32,.13]),M(new T.SphereGeometry(.13,48,32),pearl(),[-.24,-.52,.13]),M(ext(star(.17),.05,.035),mat(C.cherry,{roughness:.15,clearcoat:1}),[.7,.24,.12],[0,0,.3]));
 g.rotation.set(-.42,.1,.12);return g},

cherries(){
 const g=G(),r=mat("#b80a22",{roughness:.08,clearcoat:1,clearcoatRoughness:.04,sheen:.4,sheenColor:new T.Color("#ff5a5a")});
 const ch=(x,y,z,s,rz)=>{const q=new T.SphereGeometry(1,96,64),a=q.attributes.position;for(let i=0;i<a.count;i++){const X=a.getX(i),Y=a.getY(i),Z=a.getZ(i),d=Math.hypot(X,Z);let k=Y;if(Y>0)k-=.34*Math.exp(-(d*d)/.09);const cl=Z>0?.05*Math.exp(-(X*X)/.012)*(1-Math.abs(Y)):0;a.setXYZ(i,X*(1-cl)*1.04,k*.95,Z*(1-cl))}q.computeVertexNormals();return M(q,r,[x,y,z],[.12,0,rz],s)};
 g.add(ch(-.72,-.9,0,.68,.12),ch(.68,-.62,.18,.66,-.18));
 const st=mat("#6d8b3a",{roughness:.5});g.add(tube([[-.68,-.42,.02],[-.62,.1,.05],[-.3,.75,.05],[.15,1.25,0]],.036,st),tube([[.6,-.16,.18],[.62,.3,.15],[.45,.8,.06],[.15,1.25,0]],.036,st),M(new T.SphereGeometry(.085,32,24),mat("#7a5a34"),[.15,1.27,0],[0,0,.4],[1.3,.8,1]));
 const lf=new T.PlaneGeometry(1,1,60,40),a=lf.attributes.position,cs=[],c1=new T.Color("#3f8a35"),c2=new T.Color("#a9cf66"),cc=new T.Color();for(let i=0;i<a.count;i++){const u=a.getX(i)+.5,t=a.getY(i)*2,w=.42*Math.sin(Math.PI*u**.8)*(1-.15*u);a.setXYZ(i,u*1.35,t*w,.16*Math.abs(t)*w*2-.3*u*u+.012*Math.sin(u*46+Math.abs(t)*9));cc.lerpColors(c1,c2,Math.abs(t)<.05?.9:.12+.2*Math.sin(u*46+Math.abs(t)*9)**8);cs.push(cc.r,cc.g,cc.b)}lf.setAttribute("color",new T.Float32BufferAttribute(cs,3));lf.computeVertexNormals();
 g.add(M(lf,mat("#fff",{vertexColors:true,side:2,roughness:.38,clearcoat:.4}),[.17,1.26,.05],[.25,.15,-.35]));return g},

flower(){return bloom(["#fffdf3","#ffe9a8"],8,"#e8a51e")},
flower2(){return bloom(["#ff7fb0","#ffd0e2"],5,C.butter)},

ticket(){
 const W=2.6,H=1.25,r=.13,s=new T.Shape();s.moveTo(-W/2,-H/2);s.lineTo(.62-r,-H/2);s.absarc(.62,-H/2,r,Math.PI,0,true);s.lineTo(W/2,-H/2);const n=8,k=H/n;for(let i=0;i<n;i++)s.absarc(W/2,-H/2+k*(i+.5),k*.33,-Math.PI/2,Math.PI/2,true);s.lineTo(W/2,H/2);s.lineTo(.62+r,H/2);s.absarc(.62,H/2,r,0,Math.PI,true);s.lineTo(-W/2,H/2);for(let i=n-1;i>=0;i--)s.absarc(-W/2,-H/2+k*(i+.5),k*.33,Math.PI/2,-Math.PI/2,true);
 const q=new T.ShapeGeometry(s,24),a=q.attributes.position,uv=q.attributes.uv;for(let i=0;i<a.count;i++)uv.setXY(i,(a.getX(i)+W/2)/W,(a.getY(i)+H/2)/H);
 const t=tex(1600,770,(x,w,h)=>{x.fillStyle="#fff3df";x.fillRect(0,0,w,h);x.fillStyle="#c4122f";x.fillRect(0,0,w,150);x.fillStyle="#fff3df";x.font="700 92px 'Instrument Sans'";x.fillText("ADMIT ONE DREAMER",90,108);x.fillStyle="#c4122f";x.font="italic 600 138px 'Bodoni Moda'";x.fillText("Main Character",80,360);x.fillStyle="#5a3424";x.font="600 58px 'Instrument Sans'";x.fillText("DATE",90,480);x.fillText("SEAT",440,480);x.fillText("PRICE",760,480);x.font="500 72px 'Courier New'";x.fillText("TODAY",90,570);x.fillText("FRONT",440,570);x.fillText("FREE",760,570);x.setLineDash([16,14]);x.lineWidth=6;x.strokeStyle="#c4122f";x.beginPath();x.moveTo(1182,170);x.lineTo(1182,h);x.stroke();let y=200;while(y<700){const b=4+Math.random()*13;x.fillRect(1270,y,200,b);y+=b+4+Math.random()*10}x.save();x.translate(1530,690);x.rotate(-Math.PI/2);x.font="600 40px 'Courier New'";x.fillText("NO. 0111 0222",0,0);x.restore();x.font="600 40px 'Instrument Sans'";x.fillText("NOT TRANSFERABLE. THIS LIFE IS YOURS.",90,690);paperNoise(x,w,h,.05)});
 const g=G(M(q,mat("#fff",{map:t,side:2,roughness:.75})));g.rotation.set(-.1,.18,-.14);return g},

beads(){
 const g=G(),pts=[[-2.5,-.75],[-1.72,-.12],[-.62,.3],[.62,.3],[1.72,-.12],[2.5,-.75]].map(([x,y])=>[x,y,0]);g.add(tube(pts,.035,mat(C.cherry,{roughness:.7})));
 [["♥",-1.86,-.24,.3],["V",-.98,.2,.18],["O",0,.37,0],["W",.98,.2,-.18],["★",1.86,-.24,-.3]].forEach(([c,x,y,r],i)=>{const q=new T.SphereGeometry(.5,96,64),a=q.attributes.position,uv=q.attributes.uv;
  for(let j=0;j<a.count;j++){const X=a.getX(j),Y=a.getY(j),Z=a.getZ(j);const f=Math.sign(Z)*Math.min(Math.abs(Z),.27)*.95+Z*.12;a.setZ(j,f);uv.setXY(j,X+.5,Y+.5)}q.computeVertexNormals();
  const bg=[C.cherry,"#fffdf8","#fffdf8","#fffdf8",C.butter][i],fg=[C.cream,"#2a1a16","#2a1a16","#2a1a16",C.cherry][i];
  const t=tex(512,512,(x)=>{x.fillStyle=bg;x.fillRect(0,0,512,512);x.fillStyle=fg;if(i===0||i===4){x.save();x.translate(256,i?266:256);x.scale(150,-150);const s=(i?star(.9):heart(.85)).getPoints(40);x.beginPath();s.forEach((p,k)=>k?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));x.fill();x.restore()}else{x.font="800 285px 'Instrument Sans'";x.textAlign="center";x.fillText(c,256,358)}});
  g.add(M(q,mat("#fff",{map:t,roughness:.18,clearcoat:1}),[x,y,0],[0,0,r]))});
 g.rotation.set(-.1,0,-.05);return g},
};
function bloom([base,tip],n,mid){const g=G(),A=new T.Color(base),B=new T.Color(tip),cc=new T.Color();
 for(let k=0;k<n;k++){const q=new T.PlaneGeometry(1,1,40,50),a=q.attributes.position,cs=[],f=k*7.3,wide=n>6?.36:.56;for(let i=0;i<a.count;i++){const t=a.getX(i)*2,u=a.getY(i)+.5,w=wide*Math.sin(Math.PI*Math.min(1,u*.86+.07))**.7;a.setXYZ(i,t*w+.03*Math.sin(u*5+f),.12+u*1.15-.1*t*t*u-.05*Math.exp(-t*t*30)*u**6,.02+.16*u*(1-u)*2+.05*Math.sin(t*9+f)*u+.05*t*t+.06*Math.sin(f)*u);cc.lerpColors(B,A,Math.min(1,u*1.5));const vein=.94+.06*Math.cos(t*26);cs.push(cc.r*vein,cc.g*vein,cc.b*vein)}q.setAttribute("color",new T.Float32BufferAttribute(cs,3));q.computeVertexNormals();
  g.add(M(q,mat("#fff",{vertexColors:true,side:2,roughness:.7,sheen:.6}),[0,0,(k%2)*.05],[0,0,k/n*Math.PI*2+.06*Math.sin(f)]))}
 g.add(M(new T.SphereGeometry(.25,48,32),mat(mid,{roughness:.9}),[0,0,.1],[0,0,0],[1,1,.55]));
 for(let i=0;i<110;i++){const r=.25*Math.sqrt(i/110),t=i*2.4;g.add(M(new T.SphereGeometry(.022,10,8),mat(i%3?mid:"#8a4b1c",{roughness:.8}),[Math.cos(t)*r,Math.sin(t)*r,.1+.14*Math.sqrt(1-(r/.26)**2)]))}
 g.rotation.set(-.3,.2,.1);return g}

const S=1400,re=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});re.setSize(S,S);re.shadowMap.enabled=true;re.shadowMap.type=T.PCFSoftShadowMap;re.toneMapping=T.NeutralToneMapping;re.toneMappingExposure=1.05;document.body.append(re.domElement);
const env=new T.PMREMGenerator(re).fromScene(new RoomEnvironment(),.03).texture;
window.shoot=async(name)=>{await Promise.all(["600 80px Caveat","500 80px 'Bodoni Moda'","italic 600 80px 'Bodoni Moda'","700 80px 'Instrument Sans'"].map(f=>document.fonts.load(f)));
 const sc=new T.Scene();sc.environment=env;sc.environmentIntensity=.62;const o=objects[name]();sc.add(o);o.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(o,true),c=b.getCenter(new T.Vector3()),z=b.getSize(new T.Vector3()),R=Math.max(z.x,z.y)/2*1.06;
 const l=new T.DirectionalLight("#fff6e8",2.3);l.position.set(c.x-3.2,c.y+5,c.z+6);l.target.position.copy(c);l.castShadow=true;l.shadow.mapSize.set(4096,4096);l.shadow.radius=6;l.shadow.bias=-.0004;l.shadow.normalBias=.012;Object.assign(l.shadow.camera,{left:-3.5,right:3.5,top:3.5,bottom:-3.5,near:.1,far:20});sc.add(l,l.target);
 const cam=new T.PerspectiveCamera(24,1,.1,60);cam.position.set(c.x,c.y,c.z+z.z/2+R/Math.tan(12*Math.PI/180));cam.lookAt(c);re.render(sc,cam);return re.domElement.toDataURL("image/png")};
window.names=Object.keys(objects);window.ready=true;
