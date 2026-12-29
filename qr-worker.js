// Lee el QR (o sigue su marco) fuera del hilo principal.
const enHilo=typeof importScripts=='function';if(enHilo)importScripts('jsQR.js','ar-core.js?v=10');
let nat=null;try{if('BarcodeDetector'in self)nat=new BarcodeDetector({formats:['qr_code']})}catch(_){}
async function leer(im,esc){const r=ARC.detect(im,jsQR,esc);if(r&&(r.c&&!r.sin||r.ajeno))return r;if(!nat)return r;let ap=r;
 for(const q of await nat.detect(new ImageData(im.data,im.width,im.height))){const o=ARC.decode(q.rawValue);if(!o)continue;const p=q.cornerPoints,k=o.lado/ARC.QR,x=(p[0].x+p[1].x+p[2].x+p[3].x)/4,y=(p[0].y+p[1].y+p[2].y+p[3].y)/4,m=ARC.marco(im,p.map(v=>[x+(v.x-x)*k,y+(v.y-y)*k]));if(m)return{o,c:m.map(v=>[v[0],v[1]])};if(!ap)ap={o,c:ARC.deQR(p.map(v=>[v.x,v.y]),k),sin:true}}return ap}
async function leerQR({b,w,h,x,y,c,o,esc,rev,id}){let r=null;try{const im={data:new Uint8ClampedArray(b),width:w,height:h};if(c){const s=ARC.seguir(im,c.map(p=>[p[0]-x,p[1]-y]));r=s&&!rev?{o,c:s,seg:true}:await leer(im,1);if(s&&!(r&&r.c))r={o,c:s,seg:true}}else r=await leer(im,esc);if(r&&r.c)r.c=r.c.map(p=>[p[0]+x,p[1]+y])}catch(_){}return{r,id}}
if(enHilo)onmessage=async e=>postMessage(await leerQR(e.data));
