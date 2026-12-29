// Recorrido a pie: WASD o flechas para caminar, arrastrar para mirar. En el celular, palanca + arrastrar.
window.initWalk=function(X){
const{T,R,cam,O,draw}=X,$=i=>document.getElementById(i),el=(t,s,c)=>{const q=document.createElement(t);if(s!=null)q.textContent=s;if(c)q.className=c;return q};
const lee=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(_){return d}},gua=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};
const OJO=1.6,PASO=.45,CAIDA=.6,RAD=.22,EX={'01':0,'02':6.68,'03':17.56,'04':27.28,'05':37.5,'06':40},EY={D:0,C:6.7,B:12.95,A:19.7};
// piso, nombre, nivel del modelo
const NV=[[-16.75,'Sótano 5',1],[-15.3,'Sótano 5 posterior',1],[-13.85,'Sótano 4',2],[-12.4,'Sótano 4 posterior',2],[-10.95,'Sótano 3',3],[-9.5,'Sótano 3 posterior',3],[-8.05,'Sótano 2',4],[-6.6,'Sótano 2 posterior',4],[-5.15,'Sótano 1',6],[-3.485,'Sótano 1 posterior',6],[-2.6,'Mezanine',6],[.15,'Piso 1',7]];for(let k=2;k<16;k++)NV.push([+(3.73+2.68*(k-2)).toFixed(2),'Piso '+k,k+6]);NV.push([41.25,'Azotea',22]);
// dónde empieza cada nivel: x, y y hacia dónde mira
const SAL=i=>NV[i][1].endsWith('posterior')?[12,10,Math.PI/2]:NV[i][1]=='Mezanine'?[29.3,9.8,Math.PI/2]:[24.2,9.75,-Math.PI/2-.12];
const st=document.createElement('style');st.textContent=`body.andar #v{position:fixed;inset:0;z-index:30}body.andar #bar{display:none}body.andar{overflow:hidden}#cm{position:absolute;inset:0;pointer-events:none}#cm>*{pointer-events:auto}
#cm .a{position:absolute;left:12px;right:12px;top:12px;display:flex;flex-wrap:wrap;gap:6px;pointer-events:none}#cm .a>*{pointer-events:auto}#cm .a select{width:auto;max-width:190px}#cm .a .x{margin-left:auto}
#cm .t{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);background:var(--pan);border:1px solid var(--ln);border-radius:8px;padding:7px 12px;font-size:14px;text-align:center;pointer-events:none;width:max-content;max-width:calc(100% - 24px)}#cm .t b{display:block}
#cm .j{position:absolute;left:22px;bottom:84px;width:124px;height:124px;border-radius:50%;background:rgb(128 138 142/.28);border:2px solid rgb(255 255 255/.65);touch-action:none;display:none}#cm .j i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px;border-radius:50%;background:rgb(255 255 255/.88);box-shadow:0 1px 5px rgb(0 0 0/.4)}
@media(pointer:coarse){#cm .j{display:block}#cm .pc{display:none}}body.andar #inf{bottom:84px}@media(pointer:coarse){body.andar #inf{left:auto;right:12px;top:120px;bottom:auto;max-width:230px}}`;document.head.append(st);
// ---- sólidos: consulta exacta por punto, sin lanzar rayos
let G=null;const CE=2;
const bb=e=>{const a=e.p.map(p=>p[0]),b=e.p.map(p=>p[1]),m=Math.min,M=Math.max;return e.k=='z'?[m(...a),m(...b),M(...a),M(...b),e.z0,e.z1]:e.k=='y'?[m(...a),e.y0,M(...a),e.y1,m(...b),M(...b)]:[e.x0,m(...a),e.x1,M(...a),m(...b),M(...b)]};
function indice(){G=new Map();for(const e of X.E()){const B=bb(e),q={e,B,L:[e.p,...(e.h||[])]};for(let i=Math.floor(B[0]/CE);i<=Math.floor(B[2]/CE);i++)for(let j=Math.floor(B[1]/CE);j<=Math.floor(B[3]/CE);j++){const k=i+','+j;G.has(k)?G.get(k).push(q):G.set(k,[q])}}}
const dentro=(L,x,y)=>{let r=false;for(const P of L)for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>y)!=(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])r=!r;return r};
// tramos macizos [z0,z1] en la vertical de (x,y)
function tramos(x,y,z){const r=[];for(const q of G.get(Math.floor(x/CE)+','+Math.floor(y/CE))||[]){const B=q.B;if(B[5]<z-3||B[4]>z+2.2||x<B[0]||x>B[2]||y<B[1]||y>B[3])continue;if(q.e.k=='z'){if(dentro(q.L,x,y))r.push([B[4],B[5]]);continue}
 const u=(q.e.k=='y'?x:y)+1e-7,c=[];for(const P of q.L)for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][0]>u)!=(P[j][0]>u))c.push(P[i][1]+(u-P[i][0])*(P[j][1]-P[i][1])/(P[j][0]-P[i][0]));c.sort((a,b)=>a-b);for(let i=0;i+1<c.length;i+=2)r.push([c[i],c[i+1]])}return r}
// pisa con toda la suela, para no trabarse en juntas de pocos centímetros
const PIE=[[0,0],[.13,0],[-.13,0],[0,.13],[0,-.13]];
function suelo(x,y,z){let b=null;for(const[a,c]of PIE){for(const[,t]of tramos(x+a,y+c,z))if(t<=z+PASO&&(b==null||t>b))b=t;if(a==0&&c==0&&b!=null&&b>=z-.05)break}return b}
const RO=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4)*RAD,Math.sin(i*Math.PI/4)*RAD]).concat([[0,0]]);
const libre=(x,y,z)=>!RO.some(([a,b])=>tramos(x+a,y+b,z).some(t=>t[0]<z+1.65&&t[1]>z+PASO+.03));
// ---- estado
const S={on:false,x:0,y:0,z:0,oz:0,g:0,c:0,te:new Set(),pa:[0,0],atr:false,inv:lee('cdl-inv2',false),ac:false,n:-1};let H=null,ant=null,uz=0;
const puede=(x,y)=>{if(S.atr)return S.z;const s=suelo(x,y,S.z);return s!=null&&s>=S.z-CAIDA&&libre(x,y,s)?s:null};
function ir(i){let[x,y,g]=SAL(i),z=NV[i][0];
 // si el punto cae en un muro o un vacío, busca el lugar libre más cercano
 const ok=(a,b)=>{const s=suelo(a,b,z);return s!=null&&Math.abs(s-z)<.35&&libre(a,b,s)};if(!ok(x,y))bus:for(let r=.4;r<14;r+=.4)for(let k=0;k<20;k++){const a=x+r*Math.cos(k*.314),b=y+r*Math.sin(k*.314);if(ok(a,b)){x=a;y=b;break bus}}
 S.x=x;S.y=y;S.z=S.oz=suelo(x,y,z)??z;S.g=g;S.c=0;S.n=-1;pon()}
const actual=()=>{let r=0;NV.forEach((q,i)=>{if(q[0]<=S.z+.5)r=i});if(NV[r][1]=='Mezanine'&&S.x<21.4)r--;return r};
const cerca=(E,v)=>Object.entries(E).sort((a,b)=>Math.abs(a[1]-v)-Math.abs(b[1]-v))[0][0];
function capas(i){const n=NV[i][2];S.ac?X.capas(n==6?4:Math.max(0,n-1),n,true):X.capas(0,X.N-1,false)}
function pon(){cam.position.set(S.x,S.y,S.oz+OJO);const k=Math.cos(S.c);cam.lookAt(S.x-Math.sin(S.g)*k,S.y+Math.cos(S.g)*k,S.oz+OJO+Math.sin(S.c));const i=actual();if(i!=S.n){const v=S.n;S.n=i;H.niv.value=i;if(S.ac&&(v<0||NV[v][2]!=NV[i][2]))capas(i)}H.b.textContent=`${NV[i][1]} · cerca del eje ${cerca(EX,S.x)}-${cerca(EY,S.y)}`;draw()}
function paso(t){if(!S.on)return;requestAnimationFrame(paso);const dt=Math.min(.05,(t-uz)/1000||0);uz=t;const k=c=>S.te.has(c)?1:0;let f=k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown')-S.pa[1],l=k('KeyD')-k('KeyA')+S.pa[0],m=false;const gi=k('ArrowLeft')-k('ArrowRight');if(gi){S.g+=gi*1.7*dt;m=true}
 const h=Math.hypot(f,l);if(h>.04){const v=(k('ShiftLeft')||k('ShiftRight')?6:2.6)*dt/Math.max(1,h),sg=Math.sin(S.g),cg=Math.cos(S.g),dx=(-sg*f+cg*l)*v,dy=(cg*f+sg*l)*v,N=Math.ceil(Math.hypot(dx,dy)/.08);for(let i=0;i<N;i++){const a=dx/N,b=dy/N;let s=puede(S.x+a,S.y+b);if(s!=null){S.x+=a;S.y+=b;S.z=s}else if((s=puede(S.x+a,S.y))!=null){S.x+=a;S.z=s}else if((s=puede(S.x,S.y+b))!=null){S.y+=b;S.z=s}}m=true}
 if(S.atr){const u=k('KeyE')-k('KeyQ');if(u){S.z+=u*2.6*dt;m=true}}
 if(Math.abs(S.oz-S.z)>.002){S.oz+=(S.z-S.oz)*Math.min(1,dt*11);m=true}else S.oz=S.z;if(m)pon()}
// ---- mirar: invertida = el modelo sigue a la mano; normal = la vista va hacia donde arrastras
let ag=null;const D=R.domElement;D.addEventListener('pointerdown',e=>{if(S.on&&ag==null){ag=[e.pointerId,e.clientX,e.clientY];try{D.setPointerCapture(e.pointerId)}catch(_){}}});D.addEventListener('pointermove',e=>{if(!S.on||!ag||ag[0]!=e.pointerId)return;const q=(S.inv?1:-1)*(e.pointerType=='touch'?.0052:.0038);S.g+=(e.clientX-ag[1])*q;S.c=Math.max(-1.45,Math.min(1.45,S.c+(e.clientY-ag[2])*q));ag[1]=e.clientX;ag[2]=e.clientY;pon()});for(const v of['pointerup','pointercancel'])D.addEventListener(v,e=>{if(ag&&ag[0]==e.pointerId)ag=null});
const US=/^(Key[WASDQE]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/;addEventListener('keydown',e=>{if(!S.on||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code=='Escape'){sal();return}if(US.test(e.code)){S.te.add(e.code);e.preventDefault()}});addEventListener('keyup',e=>S.te.delete(e.code));addEventListener('blur',()=>S.te.clear());
// ---- mandos
function mandos(){const w=el('div');w.id='cm';const a=el('div',null,'a'),niv=el('select'),t=el('div',null,'t'),b=el('b'),j=el('div',null,'j'),pa=el('i');niv.setAttribute('aria-label','Ir al nivel');NV.forEach((q,i)=>niv.add(new Option(`${q[1]} (${q[0]>0?'+':''}${q[0]})`,i)));niv.onchange=()=>{ir(+niv.value);niv.blur()};a.append(niv);
 const bt=(s,v,f)=>{const q=el('button',s);if(v!=null)q.setAttribute('aria-pressed',v);q.onclick=()=>{const r=f();if(r!=null)q.setAttribute('aria-pressed',r);q.blur()};a.append(q);return q};
 bt('Acero',S.ac,()=>{S.ac=!S.ac;capas(S.n);return S.ac});
 bt('Atravesar muros',S.atr,()=>{S.atr=!S.atr;if(!S.atr){const s=suelo(S.x,S.y,S.z);if(s==null||s<S.z-CAIDA||!libre(S.x,S.y,s))ir(actual())}te();return S.atr});
 bt('Cámara invertida',S.inv,()=>{S.inv=!S.inv;gua('cdl-inv2',S.inv);return S.inv});
 bt('Salir',null,sal).className='x';
 const pc=el('span',null,'pc'),te=()=>pc.textContent='W A S D: caminar. Arrastra: mirar. Shift: rápido.'+(S.atr?' E / Q: subir y bajar.':' Esc: salir.');te();t.append(b,pc);
 j.append(pa);let id=null;const mv=e=>{const r=j.getBoundingClientRect();let x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;const h=Math.max(1,Math.hypot(x,y));x/=h;y/=h;S.pa=[x,y];pa.style.transform=`translate(${x*38}px,${y*38}px)`},fi=e=>{if(e.pointerId!=id)return;id=null;S.pa=[0,0];pa.style.transform=''};j.onpointerdown=e=>{id=e.pointerId;try{j.setPointerCapture(id)}catch(_){}mv(e);e.preventDefault()};j.onpointermove=e=>{if(e.pointerId==id)mv(e)};j.onpointerup=j.onpointercancel=fi;
 w.append(a,t,j);$('v').append(w);return{w,niv,b}}
function entra(i){if(S.on)return;if(!G)indice();ant={f:cam.fov,n:cam.near,...X.guarda()};S.on=true;S.ac=ant.ver;S.te.clear();S.pa=[0,0];document.body.classList.add('andar');O.enabled=false;cam.fov=innerWidth<innerHeight?78:66;cam.near=.06;cam.updateProjectionMatrix();H=mandos();if(document.activeElement)document.activeElement.blur();if(!S.ac)capas(0);ir(i);if(S.ac)capas(S.n);uz=performance.now();requestAnimationFrame(paso)}
function sal(){if(!S.on)return;S.on=false;ag=null;H.w.remove();document.body.classList.remove('andar');O.enabled=true;cam.fov=ant.f;cam.near=ant.n;cam.updateProjectionMatrix();X.capas(ant.d,ant.h,ant.ver);requestAnimationFrame(()=>requestAnimationFrame(X.vista))}
$('bw').onclick=()=>{const h=+$('d').value,todo=$('d').value==0&&$('h').value==X.N-1;let i=NV.findIndex(q=>q[1]=='Piso 1');if(!todo){const k=NV.findIndex(q=>q[2]==(h==5?6:Math.max(1,h))&&!q[1].endsWith('posterior'));if(k>=0)i=k}entra(i)};
return{S,NV,entra,sal,ir,suelo,libre,puede,E:X.E,bb,get on(){return S.on}}};
