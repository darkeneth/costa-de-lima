// Geometría del marcador QR: sin DOM, sirve en la página, en el worker y en node.
(function(G){
const LADO=.19, QR=.14, MOD=21;               // marco negro exterior y QR, en metros
const D={E:[1,0,0],W:[-1,0,0],N:[0,1,0],S:[0,-1,0],U:[0,0,1]};
const p4=v=>String(Math.round(v)).padStart(4,'0');
// C + nivel(2) + x(4) + y(4) + z(4) en cm con desfase + cara (1) + lado en cm (2)
const encode=o=>'C'+String(o.n).padStart(2,'0')+p4(o.x*100+100)+p4(o.y*100+100)+p4(o.z*100+2500)+o.d+String(Math.round(LADO*100)).padStart(2,'0');
// El QR es la dirección del visor con la ubicación al final: la cámara normal abre la página y el visor lee dónde está.
const URLV=typeof document!='undefined'&&!window.claude&&/^https:/.test(location.protocol)?location.origin+location.pathname.replace(/index\.html$/,'')+'#':(G.URL_VISOR||'https://claude.ai/artifact/9nFpJF9uvS63d5NTnyqf5E#');
const qr=(qrcode,o)=>{const q=qrcode(0,'L');q.addData(URLV+encode(o),'Byte');q.make();return q};
const decode=t=>{const m=/(?:^|#)C(\d\d)(\d{4})(\d{4})(\d{4})([EWNSU])(\d\d)$/.exec(t||''),s=m&&m[0].replace('#','');return m&&{n:+m[1],x:(+m[2]-100)/100,y:(+m[3]-100)/100,z:(+m[4]-2500)/100,d:m[5],lado:+m[6]/100,s}};
const ejes=d=>{const n=D[d];return d=='U'?{n,u:[0,1,0],r:[1,0,0]}:{n,u:[0,0,1],r:[-n[1],n[0],0]}};
// esquinas del marco: sup-izq, sup-der, inf-der, inf-izq (mirando el marcador)
const esquinas=o=>{const{u,r}=ejes(o.d),h=o.lado/2,C=[o.x,o.y,o.z];return[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>C.map((c,i)=>c+h*(a*r[i]+b*u[i])))};
// ---- imagen
const gris=(im,x,y)=>{const w=im.width,h=im.height,X=Math.min(Math.max(x,0),w-1.01),Y=Math.min(Math.max(y,0),h-1.01),i=X|0,j=Y|0,a=X-i,b=Y-j,d=im.data,g=k=>(d[k]*77+d[k+1]*150+d[k+2]*29)/256,k=(j*w+i)*4;return(g(k)*(1-a)+g(k+4)*a)*(1-b)+(g(k+w*4)*(1-a)+g(k+w*4+4)*a)*b};
const recta=P=>{let q=P;for(let t=0;t<3;t++){const n=q.length;let mx=0,my=0;for(const p of q){mx+=p[0];my+=p[1]}mx/=n;my/=n;let a=0,b=0,c=0;for(const p of q){const x=p[0]-mx,y=p[1]-my;a+=x*x;b+=x*y;c+=y*y}
 const th=.5*Math.atan2(2*b,a-c),N=[-Math.sin(th),Math.cos(th)],k=N[0]*mx+N[1]*my,e=q.map(p=>Math.abs(N[0]*p[0]+N[1]*p[1]-k)),s=[...e].sort((x,y)=>x-y)[n>>1];q._r=[N,k,s];const lim=Math.max(.6,3*s),z=q.filter((_,i)=>e[i]<=lim);if(z.length==n||z.length<6)break;z._r=q._r;q=z}return q._r};
const cruce=(a,b)=>{const[[x,y],k]=a,[[u,v],l]=b,t=x*v-y*u;return[(k*v-y*l)/t,(x*l-k*u)/t]};
// afina las 4 esquinas del marco con el borde negro -> blanco
function marco(im,c){for(let it=0;it<3;it++){const L=[];for(let e=0;e<4;e++){const a=c[e],b=c[(e+1)%4],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<14)return null;const n=[dy/l,-dx/l],w=l*(it?.025:.055)+1,P=[];
  for(let k=0;k<32;k++){const t=.08+.84*k/31,x=a[0]+dx*t,y=a[1]+dy*t,st=.5,m=Math.ceil(w/st),v=[];for(let i=-m;i<=m;i++)v.push(gris(im,x+n[0]*i*st,y+n[1]*i*st));let g=0,gi=0;for(let i=2;i<v.length-2;i++){const q=v[i+1]+v[i+2]-v[i-1]-v[i-2];if(q>g){g=q;gi=i}}
   if(g<36)continue;const f=i=>v[i+1]+v[i+2]-v[i-1]-v[i-2],y0=gi>2?f(gi-1):0,y2=gi<v.length-3?f(gi+1):0,q=y0-2*g+y2,o=(gi+(q?Math.max(-.5,Math.min(.5,.5*(y0-y2)/q)):0)-m)*st;P.push([x+n[0]*o,y+n[1]*o])}
  if(P.length<12)return null;L.push(recta(P))}
 const s=[cruce(L[3],L[0]),cruce(L[0],L[1]),cruce(L[1],L[2]),cruce(L[2],L[3])];if(s.some(p=>!isFinite(p[0]+p[1])))return null;c=s;c.err=Math.max(...L.map(l=>l[2]))}return c.err<2?c:null}
const doble=im=>{const w=im.width,h=im.height,W=w*2,H=h*2,d=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4;d[k]=d[k+1]=d[k+2]=gris(im,x/2-.25,y/2-.25);d[k+3]=255}return{data:d,width:W,height:H}};
// esc: 1 o 2 (al doble se leen QR lejanos o de costado)
function detect(im,jsQR,esc){const jm=esc==2?doble(im):im,q=jsQR(jm.data,jm.width,jm.height,{inversionAttempts:'dontInvert'});if(!q)return null;const o=decode(q.data);if(!o)return{ajeno:q.data};
 // centros de los 3 patrones -> esquinas aproximadas del marco (afín)
 const l=q.location,z=p=>({x:p.x/(esc||1),y:p.y/(esc||1)}),a=z(l.topLeftFinderPattern),b=z(l.topRightFinderPattern),c=z(l.bottomLeftFinderPattern),h=QR/2-3.5*QR/(17+4*(q.version||1)),k=(o.lado/2)/h,m=[(b.x+c.x)/2,(b.y+c.y)/2],X=[(b.x-a.x)/2,(b.y-a.y)/2],Y=[(a.x-c.x)/2,(a.y-c.y)/2];
 const g=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>[m[0]+k*(i*X[0]+j*Y[0]),m[1]+k*(i*X[1]+j*Y[1])]);const f=marco(im,g);if(f)return{o,c:f.map(p=>[p[0],p[1]]),err:f.err};
 // marco tapado o cortado: se deduce de las esquinas del propio QR (menos preciso)
 return{o,c:deQR([l.topLeftCorner,l.topRightCorner,l.bottomRightCorner,l.bottomLeftCorner].map(p=>{const q=z(p);return[q.x,q.y]}),o.lado/QR),sin:true}}
// amplía un cuadrado visto en perspectiva k veces desde su centro
function deQR(P,k){const[a,b,c,d]=P,sx=a[0]-b[0]+c[0]-d[0],sy=a[1]-b[1]+c[1]-d[1],x1=b[0]-c[0],x2=d[0]-c[0],y1=b[1]-c[1],y2=d[1]-c[1],D=x1*y2-x2*y1,g=(sx*y2-x2*sy)/D,h=(x1*sy-sx*y1)/D,t=(k-1)/2,f=(u,v)=>{const w=g*u+h*v+1;return[((b[0]-a[0]+g*b[0])*u+(d[0]-a[0]+h*d[0])*v+a[0])/w,((b[1]-a[1]+g*b[1])*u+(d[1]-a[1]+h*d[1])*v+a[1])/w]};return[f(-t,-t),f(1+t,-t),f(1+t,1+t),f(-t,1+t)]}
// ---- pose. Cámara: x derecha, y arriba, mira hacia -z (como three.js). Matrices 3x3 por filas.
const mul=(A,B)=>A.map(r=>[0,1,2].map(j=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j])),ap=(A,v)=>A.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]),tr=A=>[0,1,2].map(i=>[A[0][i],A[1][i],A[2][i]]);
const Rz=a=>{const c=Math.cos(a),s=Math.sin(a);return[[c,-s,0],[s,c,0],[0,0,1]]};
const rayo=(p,f,cx,cy)=>{const v=[(p[0]-cx)/f,-(p[1]-cy)/f,-1],l=Math.hypot(...v);return v.map(x=>x/l)};
function sol3(A,b){const M=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<3;i++){let p=i;for(let j=i+1;j<3;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;[M[i],M[p]]=[M[p],M[i]];if(Math.abs(M[i][i])<1e-12)return null;for(let j=0;j<3;j++)if(j!=i){const k=M[j][i]/M[i][i];for(let q=i;q<4;q++)M[j][q]-=k*M[i][q]}}return M.map((r,i)=>r[3]/r[i])}
// posición con orientación conocida
function posicion(c,X,f,cx,cy,R){const A=[[0,0,0],[0,0,0],[0,0,0]],b=[0,0,0];c.forEach((p,k)=>{const d=ap(R,rayo(p,f,cx,cy));for(let i=0;i<3;i++)for(let j=0;j<3;j++){const m=(i==j?1:0)-d[i]*d[j];A[i][j]+=m;b[i]+=m*X[k][j]}});const P=sol3(A,b);if(!P)return null;let e=0;const Rt=tr(R);c.forEach((p,k)=>{const q=ap(Rt,X[k].map((v,i)=>v-P[i]));if(q[2]>-.05){e+=1e6;return}e+=(f*q[0]/-q[2]+cx-p[0])**2+(-f*q[1]/-q[2]+cy-p[1])**2});return{P,e:Math.sqrt(e/c.length)}}
// giro (rumbo) y posición cuando los sensores dan la vertical: Rs = cámara -> mundo del sensor (z arriba)
function resolver(c,o,f,cx,cy,Rs){const X=esquinas(o),{n}=ejes(o.d),C=[o.x,o.y,o.z],ev=a=>{const R=mul(Rz(a),Rs),q=posicion(c,X,f,cx,cy,R);if(!q)return null;if(n[0]*(q.P[0]-C[0])+n[1]*(q.P[1]-C[1])+n[2]*(q.P[2]-C[2])<.03)q.e+=1e5;return q};
 let b=null;for(let i=0;i<120;i++){const a=i*Math.PI/60,q=ev(a);if(q&&(!b||q.e<b.e))b={...q,a}}if(!b)return null;for(let s=Math.PI/60;s>2e-5;s/=2)for(const t of[-s,s]){const q=ev(b.a+t);if(q&&q.e<b.e)b={...q,a:b.a+t}}return b}
// sin sensores: homografía del plano del marcador
function plano(c,o,f,cx,cy){const h=o.lado/2,U=[[-h,h],[h,h],[h,-h],[-h,-h]],A=[],b=[];c.forEach((p,i)=>{const[x,y]=U[i],u=(p[0]-cx)/f,v=-(p[1]-cy)/f;A.push([x,y,1,0,0,0,-u*x,-u*y]);b.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);b.push(v)});
 const M=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<8;i++){let p=i;for(let j=i+1;j<8;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;[M[i],M[p]]=[M[p],M[i]];if(Math.abs(M[i][i])<1e-12)return null;for(let j=0;j<8;j++)if(j!=i){const k=M[j][i]/M[i][i];for(let q=i;q<9;q++)M[j][q]-=k*M[i][q]}}const H=M.map((r,i)=>r[8]/r[i]);
 // [u v 1] ~ (x_c/-z_c ...): columnas en cámara, con z negativa hacia delante
 let r1=[H[0],H[3],-H[6]],r2=[H[1],H[4],-H[7]],t=[H[2],H[5],-1];const l=2/(Math.hypot(...r1)+Math.hypot(...r2));r1=r1.map(v=>v*l);r2=r2.map(v=>v*l);t=t.map(v=>v*l);const no=v=>{const k=Math.hypot(...v);return v.map(x=>x/k)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];r1=no(r1);const d=r1[0]*r2[0]+r1[1]*r2[1]+r1[2]*r2[2];r2=no(r2.map((v,i)=>v-d*r1[i]));const r3=cr(r1,r2);
 const E=ejes(o.d),R=[0,1,2].map(i=>[0,1,2].map(j=>E.r[i]*r1[j]+E.u[i]*r2[j]+E.n[i]*r3[j])),q=ap(R,t);return{R,P:[o.x-q[0],o.y-q[1],o.z-q[2]]}}
// sigue el marco sin volver a leer el QR; revisa que sea un marco negro con blanco por dentro
// cada lado del marco, por separado: blanco afuera, negro en el borde, blanco adentro
function seguir(im,c){const m=marco(im,c);if(!m)return null;const D=Math.hypot(m[0][0]-m[2][0],m[0][1]-m[2][1]);if(m.some((p,i)=>Math.hypot(p[0]-c[i][0],p[1]-c[i][1])>.2*D))return null;const cx=m.reduce((a,p)=>a+p[0],0)/4,cy=m.reduce((a,p)=>a+p[1],0)/4;
 for(let e=0;e<4;e++){const a=m[e],b=m[(e+1)%4];let mal=0;for(let i=1;i<10;i++){const t=i/10,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,v=k=>gris(im,cx+(x-cx)*k,cy+(y-cy)*k),n=v(.957);if(v(.87)-n<28||v(1.045)-n<28)mal++}if(mal>2)return null}return m.map(p=>[p[0],p[1]])}
const giro=w=>{const a=Math.hypot(...w);if(a<1e-9)return[[1,0,0],[0,1,0],[0,0,1]];const[x,y,z]=w.map(v=>v/a),c=Math.cos(a),s=Math.sin(a),t=1-c;return[[t*x*x+c,t*x*y-s*z,t*x*z+s*y],[t*x*y+s*z,t*y*y+c,t*y*z-s*x],[t*x*z-s*y,t*y*z+s*x,t*z*z+c]]};
function lin(A,b){const n=b.length,M=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;[M[i],M[p]]=[M[p],M[i]];if(Math.abs(M[i][i])<1e-14)return null;for(let j=0;j<n;j++)if(j!=i){const k=M[j][i]/M[i][i];for(let q=i;q<=n;q++)M[j][q]-=k*M[i][q]}}return M.map((r,i)=>r[n]/r[i])}
// pose completa: esquinas (0.4 px) + vertical del sensor (1.2 grados). Rs puede faltar.
function pose(c,o,f,cx,cy,Rs){const X=esquinas(o),{n}=ejes(o.d),C=[o.x,o.y,o.z],W=1/.4,V=57.3/1.2;
 const res=(R,P)=>{const Rt=tr(R),e=[];for(let k=0;k<4;k++){const q=ap(Rt,X[k].map((v,i)=>v-P[i])),z=Math.min(q[2],-.02);e.push((f*q[0]/-z+cx-c[k][0])*W,(-f*q[1]/-z+cy-c[k][1])*W)}if(Rs){const M=mul(R,tr(Rs));e.push(M[0][2]*V,M[1][2]*V)}return e},co=e=>e.reduce((a,v)=>a+v*v,0);
 const ini=[],h=plano(c,o,f,cx,cy);if(h)ini.push(h);if(Rs){const r=resolver(c,o,f,cx,cy,Rs);if(r)ini.push({R:mul(Rz(r.a),Rs),P:r.P})}let b=null;
 for(let{R,P}of ini){let e=res(R,P),k=co(e),l=1e-3;for(let it=0;it<40;it++){const J=[];for(let j=0;j<6;j++){const d=[0,0,0,0,0,0];d[j]=1e-6;const q=res(mul(giro(d.slice(0,3)),R),P.map((v,i)=>v+d[3+i]));J.push(q.map((v,i)=>(v-e[i])/1e-6))}const A=J.map((a,i)=>J.map((g,j)=>a.reduce((s,v,m)=>s+v*g[m],0)*(i==j?1+l:1))),s=lin(A,J.map(a=>-a.reduce((t,v,m)=>t+v*e[m],0)));if(!s)break;const R2=mul(giro(s.slice(0,3)),R),P2=P.map((v,i)=>v+s[3+i]),e2=res(R2,P2),k2=co(e2);if(k2<k){const fin=k-k2<1e-6;R=R2;P=P2;e=e2;k=k2;l/=5;if(fin)break}else{l*=6;if(l>1e8)break}}
  const fr=n.reduce((s,v,i)=>s+v*(P[i]-C[i]),0);if(fr>.03&&(!b||k<b.k))b={R,P,k,px:Math.sqrt(co(e.slice(0,8))/8)/W}}return b}
// distancia focal a partir de vistas de costado: la que deja menos error
function calibrar(vs,W,H){const co=f=>vs.reduce((s,v)=>{const q=pose(v.c,v.o,f*Math.max(W,H),W/2,H/2,v.Rs);return s+(q?Math.min(q.k,400):400)},0);let b=null;for(let f=.52;f<=1;f+=.03){const k=co(f);if(!b||k<b.k)b={f,k}}for(let s=.015;s>.001;s/=2)for(const t of[-s,s]){const k=co(b.f+t);if(k<b.k)b={f:b.f+t,k}}const m=co(b.f*1.06),n=co(b.f*.94);return{f:b.f,fiable:Math.min(m,n)-b.k>25}}
const proy=(X,R,P,f,cx,cy)=>{const q=ap(tr(R),X.map((v,i)=>v-P[i]));return q[2]<-.05?[f*q[0]/-q[2]+cx,-f*q[1]/-q[2]+cy]:null};
// orientación del celular (grados) -> matriz cámara -> mundo del sensor
function sensor(al,be,ga,or){const r=Math.PI/180,a=al*r,b=be*r,g=ga*r,X=[[1,0,0],[0,Math.cos(b),-Math.sin(b)],[0,Math.sin(b),Math.cos(b)]],Y=[[Math.cos(g),0,Math.sin(g)],[0,1,0],[-Math.sin(g),0,Math.cos(g)]];return mul(mul(mul(Rz(a),X),Y),Rz(-(or||0)*r))}
// ---- placa ME-12 (ascensor): un QR por nivel, siempre en el muro derecho de la entrada
function me12(){const pi=[[1,'Sótano 5',-16.75],[2,'Sótano 4',-13.85],[3,'Sótano 3',-10.95],[4,'Sótano 2',-8.05],[6,'Sótano 1',-5.15],[7,'Piso 1',.15]];for(let k=2;k<16;k++)pi.push([k+6,'Piso '+k,3.73+2.68*(k-2)]);pi.push([22,'Azotea',41.25]);
 const f=z=>(z>0?'+':'')+z.toFixed(2),h=pi.map(([n,t,z])=>({o:{n,x:25.75,y:10.87,z:z+1.45,d:'S',lado:LADO},titulo:`${t.toUpperCase()} (NPT ${f(z)}) - Placa ME-12`,lineas:['Pégalo en el muro DERECHO de la entrada del ascensor, visto de frente,','en su cara angosta (0.40 m), la que mira al hall.','Centro del marco: al medio del muro, a 0.20 m de cada borde,','y a 1.45 m del piso, medido desde la losa sin acabado.','Bien nivelado, con este texto hacia abajo.']}));
 h.splice(5,0,{o:{n:6,x:25.95,y:11.37,z:-1.15,d:'E',lado:LADO},titulo:'MEZANINE (NPT -2.60) - Placa ME-12',lineas:['El mezanine no tiene hall de ascensor: aquí va en el COSTADO de la placa,','en la cara que mira al eje 05.','Centro del marco: a 0.50 m del borde izquierdo de esa cara','y a 1.45 m del piso, medido desde la losa sin acabado.','Bien nivelado, con este texto hacia abajo.']});return h}
// ---- hoja A4 en PDF, a tamaño real
function pdf(hojas,qrcode){const mm=72/25.4,ob=[],add=s=>ob.push(s),t=s=>s.replace(/[\\()]/g,'\\$&'),pg=[];add('<</Type/Catalog/Pages 2 0 R>>');add('');add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
 for(const h of hojas){const q=qr(qrcode,h.o);const n=q.getModuleCount(),W=210*mm,H=297*mm,L=LADO*1000*mm,x0=(W-L)/2,y0=H-10*mm-L,g=8*mm,S=QR*1000*mm,m=S/n,x1=(W-S)/2,y1=y0+(L-S)/2;let c='0 g\n'+`${x0} ${y0} ${L} ${L} re f\n1 g\n${x0+g} ${y0+g} ${L-2*g} ${L-2*g} re f\n0 g\n`;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))c+=`${(x1+j*m).toFixed(3)} ${(y1+S-(i+1)*m).toFixed(3)} ${(m+.02).toFixed(3)} ${(m+.02).toFixed(3)} re f\n`;
  const T=(s,x,y,z,b)=>c+=`BT /F${b?1:2} ${z} Tf ${x} ${y} Td (${t(s)}) Tj ET\n`;let y=y0-11*mm;T(h.titulo,x0,y,18,1);y-=8*mm;for(const s of h.lineas){T(s,x0,y,12);y-=6*mm}
  c+=`.8 w ${x0} ${14*mm} m ${x0+100*mm} ${14*mm} l S ${x0} ${12*mm} m ${x0} ${16*mm} l S ${x0+100*mm} ${12*mm} m ${x0+100*mm} ${16*mm} l S\n`;T('Escanea este código con la cámara del celular para ver el acero de esta zona.',x0,24*mm,12,1);T('Imprime al 100%. Esta línea debe medir 10.0 cm y el marco negro 19.0 cm.',x0,8*mm,10);T(encode(h.o),x0+132*mm,14*mm,10);
  add(`<</Length ${c.length}>>stream\n${c}endstream`);add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W.toFixed(2)} ${H.toFixed(2)}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${ob.length} 0 R>>`);pg.push(ob.length)}
 ob[1]=`<</Type/Pages/Count ${pg.length}/Kids[${pg.map(p=>p+' 0 R').join(' ')}]>>`;let s='%PDF-1.4\n';const o=[];ob.forEach((b,i)=>{o.push(s.length);s+=`${i+1} 0 obj\n${b}\nendobj\n`});const x=s.length;s+=`xref\n0 ${ob.length+1}\n0000000000 65535 f \n`+o.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+`trailer<</Size ${ob.length+1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++){const k=s.charCodeAt(i);u[i]=k<256?k:63}return u}
G.ARC={deQR,qr,me12,URLV,calibrar,pose,seguir,proy,giro,LADO,QR,MOD,encode,decode,ejes,esquinas,detect,marco,resolver,posicion,plano,sensor,mul,ap,tr,Rz,pdf};
})(typeof self!='undefined'?self:globalThis);
if(typeof module!='undefined')module.exports=globalThis.ARC;
