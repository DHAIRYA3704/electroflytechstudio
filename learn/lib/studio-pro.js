function efTok(){var L=[localStorage];try{L.push(window.top.localStorage)}catch(e){}for(var i=0;i<L.length;i++){try{var a=L[i]&&JSON.parse(L[i].getItem('ef_auth')||'null');if(a&&a.token)return a.token}catch(e){}}return ''}
/* Electrofly Circuit Studio — Studio home, AI Build (Electro AI), template library, projects, classroom, schematic and project document. */
(function(){
'use strict';
const A=window.EFSTUDIO_API;if(!A)return;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const API='https://script.google.com/macros/s/AKfycbwQ5PQUr76AbfPhTxpdsPtf8Y3CahD3mHRK0Q4iKJMWcy_eqM6Kce9dt3xb7spPx_xf/exec';
const TPL=window.EFTPL||[];
const BOARD_NAMES={uno:'Arduino Uno',nano:'Arduino Nano',mega:'Arduino Mega',esp32:'ESP32',pico:'Raspberry Pi Pico'};
const fmtDate=t=>{const d=new Date(t),z=n=>String(n).padStart(2,'0');return`${z(d.getDate())}/${z(d.getMonth()+1)}/${d.getFullYear()}`};
const LSG=k=>{try{return localStorage.getItem(k)}catch(e){return null}},LSS=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const AUTH={get(){try{return JSON.parse(LSG('ef_auth')||'null')}catch(e){return null}},set(t,e){LSS('ef_auth',JSON.stringify({token:t,email:e}))},clear(){try{localStorage.removeItem('ef_auth')}catch(e){}}};
async function post(o){const a=AUTH.get();if(a&&a.token&&!o.token)o.token=a.token;const r=await fetch(API,{method:'POST',body:JSON.stringify(o)});const j=await r.json();if(j&&j.auth===false)AUTH.clear();return j}
const SID=(()=>{let s=LSG('efs_sid');if(!s){s='s'+Math.random().toString(36).slice(2,12);LSS('efs_sid',s)}return s})();

/* =========================================================== CSS */
const css=`
.sp-hidden{display:none!important}
#stView.sp-home>.row,#stView.sp-home>#stWB,#stView.sp-home>.st-help,#stView.sp-home>#stCtl{display:none!important}
#spHome{display:none;border-radius:16px;overflow:hidden;border:1px solid #d9dde3;background:#f6f8fb;box-shadow:0 10px 30px rgba(4,16,31,.12);font-family:Inter,Arial,sans-serif;color:#13233d}
#stView.sp-home #spHome{display:grid;grid-template-columns:230px minmax(0,1fr);min-height:min(82vh,820px)}
.sp-nav{background:#0b2559;color:#cfe0f5;padding:18px 14px;display:flex;flex-direction:column;gap:4px}
.sp-nav .sp-brand{display:flex;align-items:center;gap:8px;margin:0 4px 16px;font:800 15px Inter,Arial,sans-serif;color:#fff}.sp-nav .sp-brand img{width:96px;filter:brightness(0) invert(1)}
.sp-new{border:0;border-radius:10px;background:#00a6e0;color:#fff;font:800 14px Inter,Arial,sans-serif;padding:11px 12px;cursor:pointer;margin-bottom:10px}.sp-new:hover{background:#0095cc}
.sp-nav a{display:flex;gap:10px;align-items:center;padding:9px 10px;border-radius:9px;color:#cfe0f5;text-decoration:none;font:600 14px Inter,Arial,sans-serif;cursor:pointer}.sp-nav a:hover{background:#ffffff14}.sp-nav a.on{background:#ffffff22;color:#fff}
.sp-nav svg{width:18px;height:18px;flex:none}.sp-nav .sp-grow{flex:1}.sp-user{font:12px Inter,Arial,sans-serif;color:#9fb6d6;padding:8px 10px;border-top:1px solid #ffffff1f;margin-top:8px;overflow-wrap:anywhere}
.sp-user button{background:none;border:0;color:#7fd6f5;font:600 12px Inter,Arial,sans-serif;cursor:pointer;padding:0;margin-top:4px}
.sp-main{padding:26px 30px;overflow:auto;max-height:min(82vh,820px)}
.sp-hero{background:radial-gradient(1200px 380px at 50% -20%,#1f4f9b 0,#0b2559 55%,#071a40 100%);border-radius:18px;color:#fff;padding:34px 30px 26px;text-align:center;position:relative;overflow:hidden}
.sp-hero:after{content:"";position:absolute;inset:0;background-image:radial-gradient(#ffffff22 1px,transparent 1px);background-size:22px 22px;opacity:.35;pointer-events:none}
.sp-hero>*{position:relative;z-index:1}.sp-greet{display:inline-block;background:#ffffff1a;border:1px solid #ffffff33;border-radius:999px;padding:4px 12px;font:600 12px Inter,Arial,sans-serif;margin-bottom:12px}
.sp-hero h2{margin:0;font:800 clamp(26px,3.4vw,40px)/1.1 Inter,Arial,sans-serif;letter-spacing:-.02em}.sp-hero h2 span{color:#7fd6f5}
.sp-hero p{margin:10px auto 18px;max-width:620px;color:#cfe0f5;font:15px/1.5 Inter,Arial,sans-serif}
.sp-ask{max-width:760px;margin:0 auto;background:#fff;border-radius:14px;padding:12px;text-align:left;box-shadow:0 12px 30px #0006}
.sp-ask textarea{width:100%;min-height:64px;border:0;outline:0;resize:vertical;font:15px/1.45 Inter,Arial,sans-serif;color:#13233d;background:transparent}
.sp-askbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.sp-askbar select{height:34px;border:1px solid #d5dce5;border-radius:8px;padding:0 8px;font:600 13px Inter,Arial,sans-serif;background:#f6f8fb;color:#13233d}
.sp-go{margin-left:auto;border:0;border-radius:9px;background:#00a6e0;color:#fff;font:800 14px Inter,Arial,sans-serif;padding:9px 16px;cursor:pointer;display:flex;gap:6px;align-items:center}.sp-go:disabled{opacity:.6}
.sp-chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:14px}.sp-chip{border:1px solid #ffffff40;background:#ffffff14;color:#fff;border-radius:999px;padding:6px 12px;font:600 13px Inter,Arial,sans-serif;cursor:pointer}.sp-chip:hover{background:#ffffff2a}
.sp-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:18px 0}.sp-card{background:#fff;border:1px solid #e1e6ee;border-radius:14px;padding:16px;display:flex;gap:12px;align-items:flex-start;cursor:pointer;text-align:left;font:inherit;color:#0b1f3a}
.sp-card:hover{border-color:#00a6e0;box-shadow:0 6px 18px #00a6e01f}.sp-card i{width:40px;height:40px;border-radius:10px;background:#e8f6fd;display:grid;place-items:center;flex:none;font-style:normal;font-size:20px}.sp-card b{display:block;font:800 15px Inter,Arial,sans-serif}.sp-card span{font:13px/1.4 Inter,Arial,sans-serif;color:#5b6b80}
.sp-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:22px 0 12px}.sp-h h3{margin:0;font:800 18px Inter,Arial,sans-serif}.sp-h a{color:#0077b6;font:700 13px Inter,Arial,sans-serif;cursor:pointer}
.sp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
.sp-tc{background:#fff;border:1px solid #e1e6ee;border-radius:14px;overflow:hidden;display:flex;flex-direction:column;cursor:pointer;text-align:left;font:inherit;color:#0b1f3a;padding:0}
.sp-tc:hover{border-color:#00a6e0;box-shadow:0 8px 22px #0b25591a;transform:translateY(-1px)}.sp-tc .sp-thumb{height:118px;background:#0f1f3a;position:relative;overflow:hidden}
.sp-tc .sp-thumb svg{width:100%;height:100%}.sp-tc .sp-tb{padding:12px 14px 14px;display:flex;flex-direction:column;gap:5px;flex:1}
.sp-tc small{font:700 10.5px Inter,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#0077b6}.sp-tc b{font:800 15px Inter,Arial,sans-serif}.sp-tc span{font:13px/1.4 Inter,Arial,sans-serif;color:#5b6b80}
.sp-tc em{margin-top:auto;font:600 12px Inter,Arial,sans-serif;color:#14a05a;font-style:normal}
.sp-filt{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}.sp-filt button{border:1px solid #d5dce5;background:#fff;border-radius:999px;padding:6px 12px;font:600 13px Inter,Arial,sans-serif;color:#24344d;cursor:pointer}
.sp-filt button.on{background:#0b2559;border-color:#0b2559;color:#fff}.sp-filt button i{font-style:normal;opacity:.6;margin-left:4px}
.sp-search{height:38px;border:1px solid #d5dce5;border-radius:10px;padding:0 12px;font:14px Inter,Arial,sans-serif;min-width:240px;background:#fff;color:#13233d}
.sp-empty{background:#fff;border:1px dashed #cfd8e3;border-radius:14px;padding:26px;text-align:center;color:#5b6b80;font:14px/1.5 Inter,Arial,sans-serif}
.sp-btn{border:1px solid #cfd8e3;background:#fff;border-radius:9px;padding:8px 12px;font:700 13px Inter,Arial,sans-serif;color:#13233d;cursor:pointer}.sp-btn:hover{border-color:#00a6e0}
.sp-btn.p{background:#0b2559;border-color:#0b2559;color:#fff}.sp-btn.c{background:#00a6e0;border-color:#00a6e0;color:#fff}.sp-btn.d{color:#c62828}.sp-btn:disabled{opacity:.55;cursor:default}
.sp-pc{background:#fff;border:1px solid #e1e6ee;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:8px}.sp-pc b{font:800 15px Inter,Arial,sans-serif}.sp-pc span{font:12.5px Inter,Arial,sans-serif;color:#5b6b80}.sp-pc .sp-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:auto}
.sp-in{height:40px;border:1px solid #cfd8e3;border-radius:10px;padding:0 12px;font:14px Inter,Arial,sans-serif;width:100%;background:#fff;color:#13233d}.sp-ta{min-height:80px;padding:10px 12px;height:auto;resize:vertical}
.sp-box{background:#fff;border:1px solid #e1e6ee;border-radius:14px;padding:18px}.sp-box h4{margin:0 0 6px;font:800 16px Inter,Arial,sans-serif}.sp-box p{margin:0 0 12px;color:#5b6b80;font:14px/1.5 Inter,Arial,sans-serif}
.sp-two{display:grid;grid-template-columns:1fr 1fr;gap:14px}.sp-code{font:800 22px ui-monospace,Menlo,monospace;letter-spacing:.12em;color:#0b2559;background:#e8f6fd;border-radius:8px;padding:4px 10px;display:inline-block}
.sp-tbl{width:100%;border-collapse:collapse;font:13px Inter,Arial,sans-serif}.sp-tbl th,.sp-tbl td{border-bottom:1px solid #e8edf3;padding:8px 6px;text-align:left;vertical-align:top}.sp-tbl th{font-weight:800;color:#5b6b80;font-size:12px;text-transform:uppercase;letter-spacing:.05em}
.sp-msg{font:13px Inter,Arial,sans-serif;color:#c62828;margin-top:6px}.sp-ok{color:#14a05a}
/* workbench additions */
.wbb.sp-hb{font-weight:800;white-space:nowrap;display:inline-flex;align-items:center;gap:4px}#stWB .st-logo{display:none}.sp-askbar select{width:auto!important;max-width:220px}.wbb.sp-ai{background:linear-gradient(90deg,#00a6e0,#2f6fe0);color:#fff;border-color:transparent}.wbb.sp-ai:hover{filter:brightness(1.05)}
.st-main{position:relative}
#spAI{position:absolute;top:0;right:0;bottom:0;width:min(400px,100%);background:#fff;border-left:1px solid #dde1e6;box-shadow:-10px 0 30px #0b25591f;display:flex;flex-direction:column;z-index:40;transform:translateX(105%);transition:transform .22s ease}
#spAI.on{transform:none}.sp-aih{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #e8edf3}.sp-aih b{font:800 15px Inter,Arial,sans-serif;color:#13233d}.sp-aih span{font:12px Inter,Arial,sans-serif;color:#8a94a0}
.sp-aih button{margin-left:auto;border:0;background:#f1f4f8;border-radius:8px;width:30px;height:30px;cursor:pointer;color:#344}.sp-aih button+button{margin-left:4px}
.sp-ail{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px;background:#f8fafc}
.sp-m{max-width:92%;padding:9px 12px;border-radius:12px;font:13.5px/1.5 Inter,Arial,sans-serif;white-space:pre-wrap;word-wrap:break-word}.sp-m.u{align-self:flex-end;background:#0b2559;color:#fff;border-bottom-right-radius:4px}.sp-m.a{align-self:flex-start;background:#fff;border:1px solid #e1e6ee;color:#13233d;border-bottom-left-radius:4px}
.sp-m.a code{background:#eef3f8;border-radius:4px;padding:0 4px;font:12.5px ui-monospace,Menlo,monospace}.sp-m.a pre{background:#0f1f3a;color:#dbe7ff;border-radius:8px;padding:8px 10px;overflow:auto;font:12px/1.45 ui-monospace,Menlo,monospace;white-space:pre}
.sp-act{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.sp-act button{border:1px solid #cfd8e3;background:#f6f8fb;border-radius:8px;padding:5px 9px;font:700 12px Inter,Arial,sans-serif;cursor:pointer;color:#13233d}.sp-act button.c{background:#00a6e0;color:#fff;border-color:#00a6e0}
.sp-sug{display:flex;flex-direction:column;gap:8px;margin:auto 0;align-items:stretch;text-align:center}.sp-sug .sp-bot{font-size:40px}.sp-sug h4{margin:0;font:800 18px Inter,Arial,sans-serif;color:#13233d}.sp-sug p{margin:0 0 4px;color:#5b6b80;font:13px Inter,Arial,sans-serif}
.sp-sug button{border:1px solid #e1e6ee;background:#fff;border-radius:10px;padding:10px;font:600 13px Inter,Arial,sans-serif;color:#24344d;cursor:pointer;text-align:left}.sp-sug button:hover{border-color:#00a6e0}
.sp-modes{display:flex;gap:4px;padding:8px 10px 0}.sp-modes button{flex:1;border:1px solid #e1e6ee;background:#fff;border-radius:8px;padding:6px 4px;font:700 12.5px Inter,Arial,sans-serif;color:#5b6b80;cursor:pointer}.sp-modes button.on{background:#e8f6fd;border-color:#00a6e0;color:#0077b6}
.sp-aif{padding:10px;border-top:1px solid #e8edf3;display:flex;gap:8px;align-items:flex-end}.sp-aif textarea{flex:1;min-height:42px;max-height:140px;border:1px solid #cfd8e3;border-radius:10px;padding:9px 10px;font:13.5px/1.4 Inter,Arial,sans-serif;resize:none;color:#13233d;background:#fff}
.sp-aif button{border:0;border-radius:10px;background:#00a6e0;color:#fff;width:42px;height:42px;cursor:pointer;font-size:18px}.sp-aif button:disabled{opacity:.5}
.sp-typing{display:inline-flex;gap:4px}.sp-typing i{width:6px;height:6px;border-radius:50%;background:#9fb0c4;animation:spb 1s infinite}.sp-typing i:nth-child(2){animation-delay:.15s}.sp-typing i:nth-child(3){animation-delay:.3s}
@keyframes spb{0%,80%,100%{opacity:.3;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}
#spPane{position:absolute;inset:0;background:#fff;z-index:35;display:none;flex-direction:column}#spPane.on{display:flex}
.sp-ph{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #e8edf3;background:#f8fafc}.sp-ph b{font:800 15px Inter,Arial,sans-serif;color:#13233d;margin-right:auto}
.sp-pb{flex:1;overflow:auto;padding:18px}.sp-sch{background:#fffdf7;border:1px solid #e9e2cf;border-radius:10px;display:block;margin:0 auto;max-width:100%}
.sp-doc{max-width:860px;margin:0 auto;font:14px/1.6 Inter,Arial,sans-serif;color:#13233d}.sp-doc h1{font:800 28px Inter,Arial,sans-serif;margin:0 0 4px}.sp-doc h2{font:800 18px Inter,Arial,sans-serif;margin:22px 0 8px;color:#0b2559;border-bottom:2px solid #e8f6fd;padding-bottom:4px}
.sp-doc pre{background:#0f1f3a;color:#dbe7ff;border-radius:10px;padding:12px 14px;overflow:auto;font:12.5px/1.5 ui-monospace,Menlo,monospace}.sp-doc .sp-meta{color:#5b6b80;font-size:13px}.sp-doc textarea{width:100%;min-height:90px;border:1px solid #cfd8e3;border-radius:10px;padding:10px;font:14px/1.5 Inter,Arial,sans-serif}
.sp-doc ol li{margin:3px 0}.sp-printonly{display:none}@media print{.sp-printonly{display:block}}
@media(max-width:900px){#stView.sp-home #spHome{grid-template-columns:1fr}.sp-nav{flex-direction:row;flex-wrap:wrap;padding:10px}.sp-nav .sp-brand,.sp-nav .sp-grow,.sp-user{display:none}.sp-cards,.sp-two{grid-template-columns:1fr}.sp-main{padding:16px;max-height:none}}
@media print{body *{visibility:hidden!important}#spDocBody,#spDocBody *{visibility:visible!important}#spDocBody{position:absolute;left:0;top:0;width:100%}.sp-noprint{display:none!important}}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* =========================================================== icons */
const IC={home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
 proj:'<rect x="3" y="3" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="14" y="3" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3" y="14" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="14" y="14" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/>',
 tpl:'<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 9h18M9 9v11" stroke="currentColor" stroke-width="2"/>',
 cls:'<path d="M2 9l10-5 10 5-10 5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6 11v5c3 2 9 2 12 0v-5" fill="none" stroke="currentColor" stroke-width="2"/>',
 back:'<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'};
const svgI=k=>`<svg viewBox="0 0 24 24">${IC[k]}</svg>`;

/* =========================================================== layout engine (templates + AI builds) */
const WC=['#1e88e5','#fb8c00','#2bb24c','#8e24aa','#fdd835','#00acc1','#e91e63','#795548','#5e35b1','#43a047'];
const isGndPin=p=>/^(GND|AGND|VSS)(\.\d+)?$|^-$|^COM\.\d$/.test(p),isPwrPin=p=>/^(5V|3\.3V|3V3|VIN|VCC|VBUS|VSYS|IOREF|V\+|VDD|12V|\+)(\.\d+)?$/.test(p);
function fromSpec(spec){
  // spec: {name, board, parts:[[id,type,a]|{id,type,name,a}], conns:[[a,b]], code}
  const parts=[],ids={};let ci=0;
  for(const p of spec.parts||[]){const o=Array.isArray(p)?{id:p[0],type:p[1],a:p[2]||{}}:{id:p.id,type:p.type,a:p.a||p.attrs||{},name:p.name};
    if(!A.CK[o.type]||ids[o.id])continue;ids[o.id]=1;const c=A.CK[o.type];
    parts.push({id:String(o.id),type:o.type,name:o.name||'',x:0,y:0,r:0,a:Object.assign({},o.a)})}
  // names
  const cnt={};for(const p of parts){if(!p.name){const c=A.CK[p.type];cnt[p.type]=(cnt[p.type]||0)+1;p.name=c.pre+cnt[p.type]}}
  const wires=[];const seen=new Set();
  for(const [a,b] of spec.conns||[]){const [ia]=String(a).split(':'),[ib]=String(b).split(':');if(!ids[ia]||!ids[ib]||a===b)continue;const key=[a,b].sort().join('|');if(seen.has(key))continue;seen.add(key);
    const pa=String(a).split(':')[1],pb=String(b).split(':')[1];const col=isGndPin(pa)||isGndPin(pb)?'#212121':isPwrPin(pa)||isPwrPin(pb)?'#e53935':WC[(ci++)%WC.length];
    wires.push({id:'w'+A.uid(),a:String(a),b:String(b),color:col,pts:[]})}
  return{id:A.uid(),name:spec.name||'My circuit',parts,wires,code:spec.code||'',updated:Date.now(),notes:spec.notes||'',_arrange:1}}
function arrange(){
  const proj=A.proj;if(!proj)return;const board=proj.parts.find(p=>A.isBoard(p.type));const sz=p=>{const[w,h]=A.size(p);return[w||80,h||60]};
  const others=proj.parts.filter(p=>p!==board);
  // clusters: parts wired to each other directly (not through the board)
  const par={};const f=x=>{while(par[x]&&par[x]!==x)x=par[x];return x};others.forEach(p=>par[p.id]=p.id);
  for(const w of proj.wires){const ia=w.a.split(':')[0],ib=w.b.split(':')[0];if(board&&(ia===board.id||ib===board.id))continue;if(par[ia]&&par[ib]){const ra=f(ia),rb=f(ib);if(ra!==rb)par[ra]=rb}}
  const bpin={};if(board){const bd=A.BRDS[A.CK[board.type].board];for(const w of proj.wires){for(const[x,y]of[[w.a,w.b],[w.b,w.a]]){const[ix,px]=x.split(':');const iy=y.split(':')[0];if(ix===board.id&&par[iy]){const g=bd.pin(px);if(g>=0)bpin[f(iy)]=Math.min(bpin[f(iy)]??999,g)}}}}
  const groups={};others.forEach(p=>{(groups[f(p.id)]=groups[f(p.id)]||[]).push(p)});
  const order=Object.keys(groups).sort((a,b)=>(bpin[a]??999)-(bpin[b]??999));
  const [bw,bh]=board?sz(board):[0,0];const x0=board?60+bw+150:60;const maxH=Math.max(bh+220,640);
  let x=x0,y=20,colW=0;
  for(const g of order){const ps=groups[g].sort((a,b)=>({res:0}[a.type]??1)-({res:0}[b.type]??1));let gw=0,gh=0;for(const p of ps){const[w,h]=sz(p);gw+=w+(gw?26:0);gh=Math.max(gh,h)}
    if(y+gh>maxH&&y>20){x+=colW+110;y=20;colW=0}
    let cx=x;for(const p of ps){const[w,h]=sz(p);p.x=Math.round(cx);p.y=Math.round(y+(gh-h)/2);cx+=w+26}
    y+=gh+46;colW=Math.max(colW,gw)}
  if(board){const total=Math.max(y-46,bh);board.x=60;board.y=Math.round(Math.max(20,(total-bh)/2+10))}
  A.renderAll();A.fitView();A.saveNow()}
function openSpec(spec,opts={}){const p=fromSpec(spec);A.loadProject(p);showWB();
  requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{arrange();if(opts.run)setTimeout(()=>A.start(),350)},60)))}

/* =========================================================== home shell */
let view='home',tplBoard='all',tplCat='all',tplQ='';
function shellHTML(){const a=AUTH.get();
  return `<nav class="sp-nav"><div class="sp-brand"><img src="logo-light.webp" alt="Electrofly" width="96" height="34">Studio</div>
  <button class="sp-new" data-sp="new">+ New project</button>
  <a data-nav="home" class="${view==='home'?'on':''}">${svgI('home')}Home</a><a data-nav="projects" class="${view==='projects'?'on':''}">${svgI('proj')}Projects</a>
  <a data-nav="templates" class="${view==='templates'?'on':''}">${svgI('tpl')}Templates</a><a data-nav="classroom" class="${view==='classroom'?'on':''}">${svgI('cls')}Classroom</a>
  <div class="sp-grow"></div><a data-sp="open">${svgI('back')}Open current circuit</a>
  <div class="sp-user">${a?`Signed in as<br><b style="color:#fff">${esc(a.email)}</b><br><button data-sp="logout">Sign out</button>`:'Sign in to use Classroom and save AI chats.'}</div></nav>
  <div class="sp-main" id="spMain"></div>`}
function renderShell(){const h=$('#spHome');h.innerHTML=shellHTML();renderView()}
function renderView(){const m=$('#spMain');if(!m)return;$$('.sp-nav a[data-nav]').forEach(a=>a.classList.toggle('on',a.dataset.nav===view));
  if(view==='home')m.innerHTML=homeHTML();else if(view==='projects')m.innerHTML=projectsHTML();else if(view==='templates'){m.innerHTML=templatesHTML();}else if(view==='classroom'){m.innerHTML='<div class="sp-empty">Loading classroom…</div>';classroom()}}
function greet(){const h=new Date().getHours();const a=AUTH.get();const n=a&&a.email?a.email.split('@')[0]:'maker';return(h<5?'Working late':h<12?'Good morning':h<17?'Good afternoon':h<22?'Good evening':'Working late')+', '+n}
function homeHTML(){const list=A.listProjects().slice(0,4);
  return `<div class="sp-hero"><div class="sp-greet">${esc(greet())}</div><h2>Describe a circuit. <span>Wire it. Run it.</span></h2>
  <p>Tell Electro AI what you want to build. It picks the parts, wires them, writes the code and runs the simulation — then you can change any of it by hand.</p>
  <div class="sp-ask"><textarea id="spPrompt" placeholder="A night lamp that turns on in the dark…" aria-label="Describe your circuit"></textarea>
   <div class="sp-askbar"><select id="spBoard" aria-label="Board"><option value="">Board: Electro chooses</option>${Object.entries(BOARD_NAMES).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
   <span style="font:12px Inter,Arial,sans-serif;color:#8a94a0">Ctrl + Enter</span><button class="sp-go" id="spGen">✦ Generate</button></div></div>
  <div class="sp-chips">${['Blink an LED','Traffic light','Night lamp with LDR','Car parking sensor','Weather station with LCD','Smart fan with temperature','Keypad door lock','Plant watering alarm'].map(t=>`<button class="sp-chip" data-try="${esc(t)}">✦ ${esc(t)}</button>`).join('')}</div></div>
  <div class="sp-cards"><button class="sp-card" data-sp="blank"><i>＋</i><div><b>Blank project</b><span>An empty canvas: pick a board and wire it yourself.</span></div></button>
  <button class="sp-card" data-nav="templates"><i>▦</i><div><b>Templates</b><span>${TPL.length} working circuits with code, ready to run and change.</span></div></button>
  <button class="sp-card" data-nav="projects"><i>▣</i><div><b>My projects</b><span>${A.listProjects().length} saved project${A.listProjects().length===1?'':'s'} in this browser.</span></div></button></div>
  <div class="sp-h"><h3>Recent projects</h3><a data-nav="projects">View all ›</a></div>
  ${list.length?`<div class="sp-grid">${list.map(projCard).join('')}</div>`:'<div class="sp-empty">No projects yet — describe one above or open a template.</div>'}
  <div class="sp-h"><h3>Popular templates</h3><a data-nav="templates">View all ›</a></div><div class="sp-grid">${pickPopular().map(tplCard).join('')}</div>`}
function projCard(x){return `<div class="sp-pc"><b>${esc(x.name)}</b><span>${fmtDate(x.updated)} · ${x.parts} part${x.parts===1?'':'s'}</span><div class="sp-row"><button class="sp-btn p" data-sopen2="${x.id}">Open</button><button class="sp-btn" data-sdup2="${x.id}">Copy</button><button class="sp-btn d" data-sdel2="${x.id}">Delete</button></div></div>`}
function pickPopular(){const keys=['traffic','night-lamp','parking','weather','oled-demo','keypad-lock','dc-motor','wifi'];return keys.map(k=>TPL.find(t=>t.key===k&&(t.board==='uno'||k==='wifi'))).filter(Boolean)}
function projectsHTML(){const l=A.listProjects();
  return `<div class="sp-h" style="margin-top:0"><h3>My projects</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="sp-btn p" data-sp="blank">+ New project</button><button class="sp-btn" data-sp="import">Open a file (.json)</button></div></div>
  <p style="margin:-4px 0 14px;color:#5b6b80;font:13px Inter,Arial,sans-serif">Projects are saved in this browser. Use Share or Download in the circuit to keep a copy or send it to someone.</p>
  ${l.length?`<div class="sp-grid">${l.map(projCard).join('')}</div>`:'<div class="sp-empty">No saved projects yet.</div>'}`}
/* ---------- template thumbnails: tiny schematic-style preview ---------- */
const TCOL={Basics:'#00a6e0',Sensors:'#14a05a',Displays:'#8e24aa',Motors:'#fb8c00',Input:'#e91e63',IoT:'#2f6fe0'};
const SHORT={res:'R',led:'LED',btn:'BTN',pot:'POT',buz:'BUZ',servo:'SERVO',lcd:'LCD',lcd4:'LCD',oled:'OLED',hc:'SONAR',ldr:'LDR',dht:'DHT22',pir:'PIR',ring:'RING',matrix:'8×8',seg7:'7-SEG',rgb:'RGB',relay:'RELAY',motor:'MOTOR',l298n:'L298N',bat9:'9V',stepper:'STEP',keypad:'KEYPAD',enc:'ENC',joy:'JOY',irrecv:'IR',irremote:'REMOTE',flame:'FLAME',gas:'MQ-2',sound:'MIC',heart:'PULSE',soil:'SOIL',water:'WATER',irobs:'IR-OBS',lm35:'LM35',mpu:'MPU',hx711:'HX711',tilt:'TILT',touch:'TOUCH'};
function thumb(t){const col=TCOL[t.cat]||'#00a6e0';const types=[];for(const p of t.parts.slice(1)){if(p[1]==='res')continue;if(!types.includes(p[1]))types.push(p[1])}const sh=types.slice(0,5);
  let s=`<svg viewBox="0 0 300 118" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="g${t.id}" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#ffffff18"/></pattern></defs><rect width="300" height="118" fill="#0f1f3a"/><rect width="300" height="118" fill="url(#g${t.id})"/>`;
  s+=`<rect x="16" y="26" width="78" height="66" rx="7" fill="${t.board==='pico'?'#1f8a3b':t.board==='esp32'?'#1b1b1b':'#1c6fb8'}" stroke="#ffffff30"/><rect x="30" y="44" width="30" height="30" rx="3" fill="#0d0d0d"/><text x="55" y="88" fill="#fff" font-size="9" font-family="Arial" font-weight="700" text-anchor="middle">${esc(BOARD_NAMES[t.board].replace('Arduino ','').replace('Raspberry Pi ',''))}</text>`;
  sh.forEach((k,i)=>{const y=10+i*(98/Math.max(1,sh.length))+((98/Math.max(1,sh.length))-18)/2;s+=`<path d="M94 ${40+i*8} C140 ${40+i*8} 140 ${y+9} 186 ${y+9}" stroke="${WC[i%WC.length]}" stroke-width="2.2" fill="none" opacity=".9"/><rect x="186" y="${y}" width="98" height="18" rx="9" fill="${col}22" stroke="${col}"/><text x="235" y="${y+12.5}" fill="#fff" font-size="9.5" font-family="Arial" font-weight="700" text-anchor="middle">${SHORT[k]||k.toUpperCase()}</text>`});
  return s+'</svg>'}
function tplCard(t){return `<button class="sp-tc" data-tpl="${t.id}"><div class="sp-thumb">${thumb(t)}</div><div class="sp-tb"><small>Template · ${esc(BOARD_NAMES[t.board])} · ${['Starter','Builder','Maker'][t.lvl]||''}</small><b>${esc(t.t)}</b><span>${esc(t.d)}</span><em>▶ Ready to simulate</em></div></button>`}
function templatesHTML(){const cnt={};TPL.forEach(t=>cnt[t.board]=(cnt[t.board]||0)+1);const cats=[...new Set(TPL.map(t=>t.cat))];
  const list=TPL.filter(t=>(tplBoard==='all'||t.board===tplBoard)&&(tplCat==='all'||t.cat===tplCat)&&(!tplQ||(t.t+' '+t.d+' '+t.cat).toLowerCase().includes(tplQ)));
  return `<div class="sp-h" style="margin-top:0"><h3>Templates</h3><input class="sp-search" id="spTq" placeholder="Search circuits" value="${esc(tplQ)}"></div>
  <p style="margin:-4px 0 12px;color:#5b6b80;font:13px Inter,Arial,sans-serif">Open a working circuit, run it, then remix it into your own project.</p>
  <div class="sp-filt">${[['all','All',TPL.length],...Object.keys(BOARD_NAMES).map(k=>[k,BOARD_NAMES[k],cnt[k]||0])].map(([k,n,c])=>`<button class="${tplBoard===k?'on':''}" data-tb="${k}">${esc(n)}<i>${c}</i></button>`).join('')}</div>
  <div class="sp-filt">${['all',...cats].map(c=>`<button class="${tplCat===c?'on':''}" data-tc="${c}">${c==='all'?'All topics':esc(c)}</button>`).join('')}</div>
  ${list.length?`<div class="sp-grid">${list.map(tplCard).join('')}</div>`:'<div class="sp-empty">No templates match.</div>'}`}
function openTemplate(id){const t=TPL.find(x=>x.id===id);if(!t)return;openSpec({name:t.t,parts:t.parts,conns:t.conns,code:t.code,notes:t.d},{run:true});A.openCode(window.innerWidth>=1100);A.toast(`“${t.t}” is running — change anything you like.`)}

/* =========================================================== workbench integration */
function showHome(v){if(v)view=v;if(A.mode==='sim')A.stop();$('#stView').classList.add('sp-home');renderShell()}
function showWB(){$('#stView').classList.remove('sp-home');requestAnimationFrame(()=>{A.renderAll();A.fitView()})}
function blankModal(){const m=$('#stM');$('#stMBody').innerHTML=`<h2 style="margin:0 0 4px">New blank project</h2><p class="note" style="margin:0 0 14px">Pick the board you want to start with.</p>
  <div class="sp-grid">${Object.entries(BOARD_NAMES).map(([k,v])=>`<button class="sp-card" data-nb="${k}"><i class="sp-bimg" data-bk="${k}"></i><div><b>${esc(v)}</b><span>${esc((A.CK[k]||{}).d||'')}</span></div></button>`).join('')}</div>`;m.hidden=false;
  const BPH={uno:'1MbWmRlfSmRzIJH06fUi6AbGT4LIjtAY4',nano:'1gl6MGS3r6halPJwqKQC8mNSPOP0eQ2i3',mega:'1IkO1c8qYpGK2_NbNSaOJSOzB_3cwWhob',esp32:'1hKIMBNusYBiuAQ5mcR3RDd-yFrE3a00Y',pico:'1q9xdMSdeIfhPWzK4SvheXObtA6xQ5LvN'};
  $('#stMBody').querySelectorAll('.sp-bimg').forEach(i=>{const id=BPH[i.dataset.bk];i.style.cssText='width:84px;height:64px;background:#f4f8fb;border-radius:10px;overflow:hidden';if(id)i.innerHTML=`<img alt="" src="https://lh3.googleusercontent.com/d/${id}=w300" style="width:100%;height:100%;object-fit:contain;padding:4px">`})}

/* =========================================================== Electro AI */
let mode2='build',busy=false;
const chatKey=()=>'efs_ai_'+(A.proj?A.proj.id:'x');
function chat(){try{return JSON.parse(LSG(chatKey())||'[]')}catch(e){return[]}}
function saveChat(c){LSS(chatKey(),JSON.stringify(c.slice(-30)))}
let catText=null;
function catalog(){if(catText)return catText;const lines=[];const PS=window.EFPARTS||{};
  for(const c of A.CAT){if(c.k==='bb')continue;let pins=[];
    if(c.el==='svg')pins=(PS[c.svg]||{}).pins||[];else{try{const e=document.createElement(c.el);for(const[k,v]of Object.entries(c.a||{}))e.setAttribute(k,v);document.body.appendChild(e);pins=e.pinInfo||[];e.remove()}catch(er){}}
    let names=pins.map(p=>p.name);
    if(c.board){if(c.k==='mega')names=['0..53','A0..A15','SDA','SCL','5V','3.3V','VIN','GND.1..GND.5'];else names=names.filter((n,i,a)=>a.indexOf(n)===i)}
    if(c.k==='bar')names=['A1..A10','C1..C10'];
    lines.push(`${c.k} | ${c.n} | pins: ${names.join(',')} | ${c.d}`)}
  return catText=lines.join('\n')}
function ctxNow(){const p=A.proj;const b=A.boardPart();return{board:b?A.CK[b.type].board:'',boardType:b?b.type:'',boardId:b?b.id:'',name:p.name,
  parts:p.parts.filter(x=>!A.isBoard(x.type)).map(x=>({id:x.id,type:x.type,name:x.name,a:x.a})),conns:p.wires.map(w=>[w.a,w.b].map(r=>b&&r.split(':')[0]===b.id?'board:'+r.split(':')[1]:r)),code:A.getCode().slice(0,9000),serial:(A.serial()||'').slice(-1500),
  error:(($('#stErr')&&!$('#stErr').hidden)?$('#stErr').textContent:'').slice(0,400),catalog:catalog()}}
function aiPanel(){let p=$('#spAI');if(p)return p;p=document.createElement('aside');p.id='spAI';p.setAttribute('aria-label','Electro AI');
  p.innerHTML=`<div class="sp-aih"><b>✦ Electro AI</b><span id="spAIs">Builds, explains and fixes circuits</span><button data-ai="new" title="New chat" aria-label="New chat">＋</button><button data-ai="close" aria-label="Close">✕</button></div>
  <div class="sp-ail" id="spAIl"></div><div class="sp-modes">${[['learn','Learn'],['chat','Chat'],['code','Code'],['build','Build']].map(([k,n])=>`<button data-aim="${k}" class="${mode2===k?'on':''}">${n}</button>`).join('')}</div>
  <div class="sp-aif"><textarea id="spAIin" placeholder="Build, test or ask about this circuit…" rows="1"></textarea><button id="spAIgo" aria-label="Send">➤</button></div>`;
  $('.st-main').appendChild(p);return p}
function md(t){let s=esc(t);s=s.replace(/```[a-z+]*\n?([\s\S]*?)```/g,(m,c)=>`<pre>${c}</pre>`).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');return s}
function renderChat(){const l=$('#spAIl');if(!l)return;const c=chat();
  if(!c.length){l.innerHTML=`<div class="sp-sug"><div class="sp-bot">🤖</div><h4>What should we build?</h4><p>Electro reads this circuit and its code. Try one of these:</p>
   ${['Make the LED blink twice as fast','Explain this circuit for a Class 8 student','Add a push button to the circuit','Why is my code not working?'].map(t=>`<button data-aq="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;return}
  l.innerHTML=c.map((m,i)=>`<div class="sp-m ${m.role==='user'?'u':'a'}">${m.role==='user'?esc(m.text):md(m.text)}${m.spec?`<div class="sp-act"><button class="c" data-aapply="${i}">${m.applied?'Rebuild this circuit':'Build this circuit'}</button>${m.applied&&m.prev?`<button data-aundo="${i}">Undo</button>`:''}</div>`:''}${m.retry?`<div class="sp-act"><button class="c" data-aretry="${i}">↻ Try again</button></div>`:''}${m.code&&!m.spec?`<div class="sp-act"><button class="c" data-acode="${i}">${m.applied?'Insert again':'Use this code'}</button>${m.applied&&m.prevCode!=null?`<button data-aucode="${i}">Undo</button>`:''}</div>`:''}</div>`).join('')+(busy?'<div class="sp-m a"><span class="sp-typing"><i></i><i></i><i></i></span></div>':'');
  l.scrollTop=1e9}
function openAI(on){const p=aiPanel();p.classList.toggle('on',on!==false);renderChat();if(on!==false)setTimeout(()=>$('#spAIin')&&$('#spAIin').focus(),50)}
const HWRX=/\b(led|leds|button|buttons|buzzer|sensor|motor|motors|servo|lcd|oled|display|resistor|relay|ultrasonic|ldr|potentiometer|keypad|neopixel|dht|dht11|dht22|stepper|ir|mpu6050|hx711|speaker|switch|battery|joystick|rgb|board|esp32|nano|mega|pico|wire|wires)\b/i;
const CHGRX=/\b(add|change|make|remove|delete|fix|update|increase|decrease|set|use|put|show|replace|turn|create|implement|continue|convert|modify|improve|stop|count|score|points?|game|level|lives?|reset|restart|faster|slower|blink|beep)\b/i;
function pickMode(text,opts){let m=opts.mode||mode2;if(opts.mode)return m;const hasCircuit=A.proj&&A.proj.parts&&A.proj.parts.filter(x=>!A.isBoard(x.type)).length>0;const change=CHGRX.test(text);
  if(!hasCircuit||!change)return m;if(m==='learn'||m==='chat')return HWRX.test(text)?'build':'code';if(m==='build'&&!HWRX.test(text))return 'code';return m}
async function askAI(text,opts={}){if(busy||!text.trim())return;const c=chat();c.push({role:'user',text:text.trim()});saveChat(c);busy=true;renderChat();$('#spAIgo').disabled=true;
  const useMode=pickMode(text,opts),change=CHGRX.test(text);
  try{const msgs=c.map(m=>({role:m.role,text:m.role==='assistant'&&m.spec?(m.text+'\n[built circuit: '+(m.spec.parts||[]).length+' parts]'):m.text})).slice(-12);
    const j=await Promise.race([post({action:'studioAi',mode:useMode,sid:SID,token:efTok(),messages:msgs,ctx:Object.assign(ctxNow(),{want:opts.board||''})}),new Promise((_,rej)=>setTimeout(()=>rej(new Error('Electro took too long. Please press Try again.')),95000))]);
    if(!j||!j.ok)throw new Error((j&&j.error)||'Electro could not answer right now.');
    const m={role:'assistant',text:j.reply||'Done.'};
    if(j.project&&j.project.parts&&j.project.parts.length)m.spec=j.project;else if(j.code)m.code=j.code;
    c.push(m);saveChat(c);busy=false;renderChat();
    if(m.spec&&(opts.auto||useMode==='build'||change))applySpec(c.length-1,true);else if(m.code&&(useMode==='code'||opts.auto||change))applyCode(c.length-1)}
  catch(e){busy=false;c.push({role:'assistant',text:'⚠ '+(e.message==='Failed to fetch'?'No internet connection — check your network.':e.message),retry:text.trim()});saveChat(c);renderChat()}
  finally{busy=false;const b=$('#spAIgo');if(b)b.disabled=false}}
function applySpec(i,autoRun){const c=chat();const m=c[i];if(!m||!m.spec)return;const prev=JSON.stringify(A.proj);const s=m.spec;
  const bt=s.board&&A.CK[s.board]?s.board:(A.boardPart()?A.boardPart().type:'uno');
  const parts=[[bt+'1',bt,{}]];const rename={board:bt+'1'};for(const p of s.parts||[]){if(p.type&&A.isBoard(p.type)){rename[p.id]=bt+'1';continue}if(p.id==='board')continue;parts.push(p)}
  const conns=(s.conns||[]).map(([a,b])=>[String(a),String(b)].map(x=>{const[id,pin]=x.split(':');return(rename[id]||id)+':'+pin}));
  const keepId=A.proj.id;const spec={name:s.name||A.proj.name,parts,conns,code:s.code||A.getCode(),notes:s.summary||''};
  const np=fromSpec(spec);np.id=keepId;A.loadProject(np);
  const msgs=chat();msgs.forEach((x,k)=>{if(k!==i)x.applied=false});saveChat(msgs);
  const cc=chat();cc[i].applied=true;cc[i].prev=prev;saveChat(cc);LSS('efs_ai_'+keepId,JSON.stringify(cc));
  requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{arrange();const er=A.compileCheck(A.getCode());
    if(er&&!m.fixTried){m.fixTried=1;const c2=chat();c2[i].fixTried=1;saveChat(c2);A.toast('Electro is fixing a code error…');askAI(`The code has a compile error on line ${er.line||'?'}: ${er.msg}. Please fix it (keep the same circuit).`,{mode:'code',auto:true});return}
    if(autoRun&&!er)setTimeout(()=>A.start(),300);renderChat()},80)))}
function applyCode(i){const c=chat();const m=c[i];if(!m||!m.code)return;const prev=A.getCode();A.setCode(m.code);A.openCode(true);m.applied=true;m.prevCode=prev;saveChat(c);renderChat();
  const er=A.compileCheck(m.code);if(er){A.showErr(er.msg,er.line);A.toast('The new code has an error — ask Electro to fix it.',1)}else{A.toast('Code updated — starting the simulation.');if(A.mode==='sim')A.stop();setTimeout(()=>A.start(),200)}}

/* =========================================================== schematic */
function nets(){try{return A.nets()}catch(e){return k=>k}}
function schematic(){const p=A.proj;const board=A.boardPart();const net=nets();const B=A.BINFO();
  const others=p.parts.filter(x=>x!==board&&x.type!=='bb'&&x.type!=='irremote');
  const pinNames=part=>{try{return A.pinsOf(part).map(q=>q.name)}catch(e){return[]}};
  // nets per pin
  const used=new Map();const netOf=(id,pin)=>net(id+':'+pin);
  const bnets={};if(board){const bd=A.BRDS[A.CK[board.type].board];for(const n of pinNames(board)){const k=netOf(board.id,n);const g=bd.pin(n);const pw=bd.pw[n];if(/^GND|^AGND/.test(n))bnets[k]=bnets[k]||{kind:'gnd',label:'GND'};else if(pw!=null)bnets[k]=bnets[k]||{kind:'pwr',label:pw+'V'};else if(g>=0)bnets[k]=bnets[k]||{kind:'sig',label:n,g}}}
  for(const pt of p.parts)if(pt.type==='bat9'||pt.type==='bat4'){bnets[netOf(pt.id,'+')]=bnets[netOf(pt.id,'+')]||{kind:'pwr',label:(pt.type==='bat9'?'9':'6')+'V BAT'};bnets[netOf(pt.id,'-')]=bnets[netOf(pt.id,'-')]||{kind:'gnd',label:'GND'}}
  const comps=[];let nid=1;const local={};
  for(const c of others){const pins=pinNames(c).filter(n=>!/^(1\.r|2\.r)$/.test(n)).filter(n=>{const k=netOf(c.id,n);return p.wires.some(w=>net(w.a)===k||net(w.b)===k)||bnets[k]});if(!pins.length&&c.type!=='bat9'&&c.type!=='bat4')continue;comps.push({c,pins})}
  // label for every non-board net
  const label=k=>{if(bnets[k])return bnets[k];if(!local[k])local[k]={kind:'net',label:'N'+(nid++)};return local[k]};
  const sigPins=[];for(const k in bnets)if(bnets[k].kind==='sig'&&comps.some(x=>x.pins.some(n=>netOf(x.c.id,n)===k)))sigPins.push(bnets[k]);sigPins.sort((a,b)=>a.g-b.g);
  const BW=190,BX=40,BY=40,ph=24;const BH=Math.max(120,sigPins.length*ph+60);
  let y=30;const CX=520,CW=200;const out=[];let H=BH+BY+40;
  const sy=[];comps.forEach(o=>{const h=Math.max(60,o.pins.length*22+34);o.y=y;o.h=h;y+=h+26});H=Math.max(H,y+20);const W=CX+CW+170;
  let s=`<svg class="sp-sch" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Arial,Helvetica,sans-serif">`;
  s+=`<rect x="8" y="8" width="${W-16}" height="${H-16}" fill="none" stroke="#c9bfa3" stroke-width="1"/>`;
  if(board){s+=`<rect x="${BX}" y="${BY}" width="${BW}" height="${BH}" fill="#fff" stroke="#13233d" stroke-width="2"/><text x="${BX+BW/2}" y="${BY+22}" text-anchor="middle" font-size="14" font-weight="700" fill="#13233d">${esc(A.CK[board.type].n)}</text><text x="${BX+BW/2}" y="${BY+38}" text-anchor="middle" font-size="11" fill="#6b7a8c">${esc(board.name)}</text>`;
    sigPins.forEach((q,i)=>{q.y=BY+56+i*ph;q.x=BX+BW;s+=`<line x1="${q.x}" y1="${q.y}" x2="${q.x+22}" y2="${q.y}" stroke="#13233d" stroke-width="1.6"/><text x="${q.x-6}" y="${q.y+4}" text-anchor="end" font-size="11" fill="#13233d">${esc(q.label)}</text>`})}
  const sym=(t,x,y)=>{if(t==='gnd')return`<g stroke="#13233d" stroke-width="1.6"><line x1="${x}" y1="${y}" x2="${x-14}" y2="${y}"/><line x1="${x-14}" y1="${y-8}" x2="${x-14}" y2="${y+8}"/><line x1="${x-19}" y1="${y-5}" x2="${x-19}" y2="${y+5}"/><line x1="${x-24}" y1="${y-2}" x2="${x-24}" y2="${y+2}"/></g>`;
    return''};
  let ch=0;
  comps.forEach(o=>{const c=o.c,cx=CX,cy=o.y;s+=`<rect x="${cx}" y="${cy}" width="${CW}" height="${o.h}" rx="6" fill="#fff" stroke="#13233d" stroke-width="1.8"/><text x="${cx+CW/2}" y="${cy+18}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#13233d">${esc(c.name)}</text><text x="${cx+CW/2}" y="${cy+31}" text-anchor="middle" font-size="10" fill="#6b7a8c">${esc(A.CK[c.type].n)}${c.type==='res'?' '+(c.a.value||'220')+' Ω':''}</text>`;
    o.pins.forEach((n,i)=>{const py=cy+46+i*22;const k=netOf(c.id,n);const L=label(k);s+=`<line x1="${cx-26}" y1="${py}" x2="${cx}" y2="${py}" stroke="#13233d" stroke-width="1.6"/><text x="${cx+6}" y="${py+4}" font-size="10.5" fill="#13233d">${esc(n)}</text>`;
      if(L.kind==='gnd')s+=sym('gnd',cx-26,py);
      else if(L.kind==='pwr')s+=`<path d="M${cx-26} ${py}h-6l-6 -7h-${Math.max(28,L.label.length*6.5)}v14h${Math.max(28,L.label.length*6.5)}z" fill="#fff3d6" stroke="#b7791f" stroke-width="1.2"/><text x="${cx-40-Math.max(28,L.label.length*6.5)/2}" y="${py+4}" text-anchor="middle" font-size="10" font-weight="700" fill="#8a5a00">${esc(L.label)}</text>`;
      else if(L.kind==='sig'&&board&&L.y!=null){const lane=BX+BW+40+((ch++)%12)*16;s+=`<path d="M${cx-26} ${py} H${lane+30} V${L.y} H${L.x+22}" fill="none" stroke="#1e6fd1" stroke-width="1.5"/><circle cx="${L.x+22}" cy="${L.y}" r="2.6" fill="#1e6fd1"/>`}
      else s+=`<path d="M${cx-26} ${py}h-6l-5 -6h-34v12h34z" fill="#eef5ff" stroke="#1e6fd1" stroke-width="1.1"/><text x="${cx-54}" y="${py+3.5}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1e4f9a">${esc(L.label)}</text>`})});
  s+=`<text x="${W-20}" y="${H-18}" text-anchor="end" font-size="10" fill="#9a8f73">${esc(p.name)} · Electrofly Circuit Studio · ${fmtDate(Date.now())}</text></svg>`;return s}
function pane(title,body,tools){let p=$('#spPane');if(!p){p=document.createElement('div');p.id='spPane';$('.st-main').appendChild(p)}
  p.innerHTML=`<div class="sp-ph sp-noprint"><b>${esc(title)}</b>${tools||''}<button class="wbb" data-pane="close">← Back to circuit</button></div><div class="sp-pb">${body}</div>`;p.classList.add('on')}
function openSchematic(){pane('Schematic',`<p class="note sp-noprint" style="margin:0 0 10px;color:#5b6b80;font:13px Inter,Arial,sans-serif">Generated from your wiring. Blue lines go to board pins; GND and power use symbols; N1, N2… mark wires between parts.</p>${schematic()}`,'<button class="wbb" data-pane="svg">Download SVG</button>')}
/* =========================================================== document */
function docHTML(){const p=A.proj;const b=A.boardPart();const net=nets();
  const bom={};for(const x of p.parts){if(x.type==='bb'&&false)continue;const c=A.CK[x.type];const key=c.n+(x.type==='res'?' '+(x.a.value||'220')+' Ω':'')+(x.a&&x.a.color&&x.type==='led'?' ('+x.a.color+')':'');(bom[key]=bom[key]||[]).push(x.name)}
  const name=id=>{const x=p.parts.find(q=>q.id===id);return x?x.name:id};const pl=ref=>{const[id,pin]=ref.split(':');return`${name(id)} · ${pin}`};
  const steps=[];if(b)steps.push(`Place the ${A.CK[b.type].n}.`);for(const x of p.parts)if(x!==b&&x.type!=='bb')steps.push(`Place ${x.name} (${A.CK[x.type].n}${x.type==='res'?', '+(x.a.value||'220')+' Ω':''}).`);
  for(const w of p.wires)steps.push(`Connect ${pl(w.a)} → ${pl(w.b)}.`);
  return `<div class="sp-doc" id="spDocBody"><h1>${esc(p.name)}</h1><div class="sp-meta">${b?esc(A.CK[b.type].n)+' · ':''}${p.parts.length} parts · ${p.wires.length} wires · ${fmtDate(Date.now())} · Electrofly Circuit Studio</div>
  <h2>About this project</h2><textarea id="spNotes" class="sp-noprint" placeholder="Describe what your circuit does, what you learned, and how to use it.">${esc(p.notes||'')}</textarea><p class="sp-printonly" style="white-space:pre-wrap">${esc(p.notes||'')}</p>
  <h2>Parts list</h2><table class="sp-tbl"><tr><th>Qty</th><th>Part</th><th>Names</th></tr>${Object.entries(bom).map(([k,v])=>`<tr><td>${v.length}</td><td>${esc(k)}</td><td>${esc(v.join(', '))}</td></tr>`).join('')}</table>
  <h2>Wiring</h2>${p.wires.length?`<table class="sp-tbl"><tr><th>#</th><th>From</th><th>To</th><th>Wire</th></tr>${p.wires.map((w,i)=>`<tr><td>${i+1}</td><td>${esc(pl(w.a))}</td><td>${esc(pl(w.b))}</td><td><span style="display:inline-block;width:26px;height:6px;border-radius:3px;background:${w.color}"></span></td></tr>`).join('')}</table>`:'<p>No wires yet.</p>'}
  <h2>Build steps</h2><ol>${steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
  <h2>Schematic</h2>${schematic()}
  <h2>Code</h2><pre>${esc(A.getCode())}</pre>
  <p class="sp-meta">Made with Electrofly Circuit Studio — electroflytechstudio.in/learn</p></div>`}
function openDoc(){pane('Project document',docHTML(),'<button class="wbb" data-pane="print">Print / Save as PDF</button><button class="wbb" data-pane="html">Download</button>');
  const n=$('#spNotes');if(n)n.oninput=()=>{A.proj.notes=n.value;A.saveNow()}}

/* =========================================================== classroom */
async function classroom(){const m=$('#spMain');const a=AUTH.get();
  if(!a){m.innerHTML=loginHTML();return}
  try{const j=await post({action:'clsMine'});if(!j.ok){if(j.auth===false){m.innerHTML=loginHTML();return}throw new Error(j.error)}
    const teach=j.teach||[],join=j.joined||[];
    m.innerHTML=`<div class="sp-h" style="margin-top:0"><h3>Classroom</h3><span style="font:13px Inter,Arial,sans-serif;color:#5b6b80">${esc(a.email)}</span></div>
    <div class="sp-two"><div class="sp-box"><h4>Create a class</h4><p>Give the class a name. Students join with the class code, you assign projects, then open and mark what they build.</p><input class="sp-in" id="spCn" placeholder="Class name (e.g. Class 8 – Robotics)"><div style="margin-top:10px"><button class="sp-btn p" data-cls="create">Create class</button></div><div class="sp-msg" id="spCm"></div></div>
    <div class="sp-box"><h4>Join a class</h4><p>Enter the 6-letter code from your teacher.</p><input class="sp-in" id="spJc" placeholder="Class code" style="text-transform:uppercase;letter-spacing:.12em"><div style="margin-top:10px"><button class="sp-btn c" data-cls="join">Join class</button></div><div class="sp-msg" id="spJm"></div></div></div>
    <div class="sp-h"><h3>Classes I teach</h3></div>${teach.length?`<div class="sp-grid">${teach.map(c=>`<div class="sp-pc"><b>${esc(c.name)}</b><span>Code <span class="sp-code" style="font-size:15px">${esc(c.code)}</span></span><span>${c.students} student${c.students===1?'':'s'} · ${c.assignments} assignment${c.assignments===1?'':'s'}</span><div class="sp-row"><button class="sp-btn p" data-copen="${c.id}">Open</button></div></div>`).join('')}</div>`:'<div class="sp-empty">You have not created a class yet.</div>'}
    <div class="sp-h"><h3>Classes I joined</h3></div>${join.length?`<div class="sp-grid">${join.map(c=>`<div class="sp-pc"><b>${esc(c.name)}</b><span>Teacher: ${esc(c.teacher)}</span><span>${c.assignments} assignment${c.assignments===1?'':'s'}</span><div class="sp-row"><button class="sp-btn p" data-copen="${c.id}">Open</button></div></div>`).join('')}</div>`:'<div class="sp-empty">Join a class with the code from your teacher.</div>'}`}
  catch(e){m.innerHTML=`<div class="sp-empty">Classroom could not load: ${esc(e.message)}<br><br><button class="sp-btn" data-nav="classroom">Try again</button></div>`}}
function loginHTML(){return `<div class="sp-h" style="margin-top:0"><h3>Classroom</h3></div><div class="sp-box" style="max-width:520px"><h4>Sign in to use Classroom</h4><p>Use the same email as your Electrofly account. We send a 6-digit code — no password needed.</p>
  <div id="spL1"><input class="sp-in" id="spLe" type="email" placeholder="you@example.com" autocomplete="email"><div style="margin-top:10px"><button class="sp-btn p" data-cls="otp">Send code</button></div></div>
  <div id="spL2" hidden><input class="sp-in" id="spLc" inputmode="numeric" maxlength="6" placeholder="6-digit code" autocomplete="one-time-code"><div style="margin-top:10px;display:flex;gap:8px"><button class="sp-btn p" data-cls="verify">Sign in</button><button class="sp-btn" data-cls="back">Use another email</button></div></div><div class="sp-msg" id="spLm"></div></div>`}
let curClass=null;
async function openClass(id){const m=$('#spMain');m.innerHTML='<div class="sp-empty">Loading class…</div>';
  try{const j=await post({action:'clsGet',id});if(!j.ok)throw new Error(j.error);curClass=j;const c=j.cls,teacher=j.role==='teacher';
    m.innerHTML=`<div class="sp-h" style="margin-top:0"><h3>${esc(c.name)}</h3><button class="sp-btn" data-nav="classroom">← All classes</button></div>
    ${teacher?`<div class="sp-box" style="margin-bottom:14px"><h4>Share this code with your students</h4><span class="sp-code">${esc(c.code)}</span> <span style="font:13px Inter,Arial,sans-serif;color:#5b6b80;margin-left:8px">${j.students.length} student${j.students.length===1?'':'s'} joined</span>
     <div style="margin-top:14px"><h4>Assign a project</h4><p>The circuit that is open in the studio now (“${esc(A.proj.name)}”) becomes the starter project for every student.</p>
     <input class="sp-in" id="spAt" placeholder="Assignment title" value="${esc(A.proj.name)}"><textarea class="sp-in sp-ta" id="spAd" placeholder="Instructions for students" style="margin-top:8px"></textarea>
     <div style="display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap"><label style="font:13px Inter,Arial,sans-serif;color:#5b6b80">Due date <input class="sp-in" id="spAdue" placeholder="DD/MM/YYYY" style="width:140px;display:inline-block;height:36px"></label><button class="sp-btn p" data-cls="assign">Assign to class</button></div><div class="sp-msg" id="spAm"></div></div></div>`:''}
    <div class="sp-h"><h3>Assignments</h3></div>${j.assignments.length?j.assignments.map(a=>assignHTML(a,teacher)).join(''):'<div class="sp-empty">No assignments yet.</div>'}
    ${teacher&&j.students.length?`<div class="sp-h"><h3>Students</h3></div><div class="sp-box"><table class="sp-tbl"><tr><th>Student</th><th>Joined</th></tr>${j.students.map(s=>`<tr><td>${esc(s.email)}</td><td>${esc(s.at)}</td></tr>`).join('')}</table></div>`:''}`}
  catch(e){m.innerHTML=`<div class="sp-empty">${esc(e.message)}<br><br><button class="sp-btn" data-nav="classroom">Back</button></div>`}}
function assignHTML(a,teacher){const s=a.mine;return `<div class="sp-box" style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><h4>${esc(a.title)}</h4><p style="margin:0">${esc(a.desc||'')}</p><p style="margin:6px 0 0;font-size:12.5px">Set ${esc(a.at)}${a.due?' · Due '+esc(a.due):''}</p></div>
  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:flex-start"><button class="sp-btn" data-astart="${a.id}">Open starter</button>${teacher?`<button class="sp-btn p" data-asubs="${a.id}">Submissions (${a.subs||0})</button>`:`<button class="sp-btn c" data-asub="${a.id}">${s?'Submit again':'Submit my circuit'}</button>`}</div></div>
  ${!teacher&&s?`<p style="margin:10px 0 0;font-size:13px" class="sp-ok">Submitted ${esc(s.at)}${s.marks!==''&&s.marks!=null?` · Marks: <b>${esc(s.marks)}</b>`:' · waiting for marks'}${s.feedback?` · “${esc(s.feedback)}”`:''}</p>`:''}<div id="spSubs_${a.id}"></div></div>`}
async function showSubs(aid){const box=$('#spSubs_'+aid);box.innerHTML='<p>Loading…</p>';try{const j=await post({action:'clsSubs',id:aid});if(!j.ok)throw new Error(j.error);
  box.innerHTML=j.subs.length?`<table class="sp-tbl" style="margin-top:12px"><tr><th>Student</th><th>Submitted</th><th>Circuit</th><th>Marks</th><th>Feedback</th><th></th></tr>${j.subs.map(s=>`<tr><td>${esc(s.email)}</td><td>${esc(s.at)}</td><td><button class="sp-btn" data-sopen3="${s.id}">Open</button></td><td><input class="sp-in" style="width:70px;height:34px" id="spMk_${s.id}" value="${esc(s.marks)}"></td><td><input class="sp-in" style="height:34px" id="spFb_${s.id}" value="${esc(s.feedback)}"></td><td><button class="sp-btn p" data-smark="${s.id}">Save</button></td></tr>`).join('')}</table>`:'<p style="margin-top:10px">No submissions yet.</p>'}catch(e){box.innerHTML=`<p class="sp-msg">${esc(e.message)}</p>`}}
let subCache={};

/* =========================================================== events */
function wire(){
  // home container
  const v=$('#stView');if(!$('#spHome')){const h=document.createElement('div');h.id='spHome';v.insertBefore(h,v.firstChild)}
  // workbench buttons
  const l=$('#stWB .wbl');if(l&&!$('#spHomeBtn')){const b=document.createElement('button');b.className='wbb sp-hb';b.id='spHomeBtn';b.innerHTML='⌂ Home';l.insertBefore(b,l.firstChild);b.onclick=()=>showHome('home')}
  const r=$('#stWB .wbr');if(r&&!$('#spAIBtn')){const ex=$('#stExamples');if(ex){ex.textContent='Templates';ex.onclick=e=>{e.stopImmediatePropagation();showHome('templates')}}
    const pr=$('#stProjects');if(pr)pr.onclick=e=>{e.stopImmediatePropagation();showHome('projects')};
    const sch=document.createElement('button');sch.className='wbb';sch.textContent='Schematic';sch.onclick=openSchematic;
    const doc=document.createElement('button');doc.className='wbb';doc.textContent='Document';doc.onclick=openDoc;
    const ai=document.createElement('button');ai.className='wbb sp-ai';ai.id='spAIBtn';ai.innerHTML='✦ Electro AI';ai.onclick=()=>openAI(!$('#spAI')||!$('#spAI').classList.contains('on'));
    const sh=$('#stShare');r.insertBefore(sch,sh);r.insertBefore(doc,sh);r.insertBefore(ai,$('#stRun'))}
  const h2=$('#stView>.row h2');if(h2)h2.textContent='Circuit Studio';
  document.addEventListener('click',async e=>{const t=e.target;if(!t.closest)return;
    const nav=t.closest('[data-nav]');if(nav&&(nav.closest('#spHome'))){e.preventDefault();view=nav.dataset.nav;if(view==='classroom'){renderView()}else renderView();return}
    const sp=t.closest('[data-sp]');if(sp&&sp.closest('#spHome')){const k=sp.dataset.sp;
      if(k==='new'||k==='blank'){blankModal();return}if(k==='open'){showWB();return}if(k==='import'){$('#stFile').click();return}if(k==='logout'){AUTH.clear();renderShell();return}}
    const nb=t.closest('[data-nb]');if(nb){A.loadProject(A.newProject('My '+BOARD_NAMES[nb.dataset.nb]+' circuit',nb.dataset.nb));A.closeModal();showWB();A.toast('New project ready — add parts from the left.');return}
    const tp=t.closest('[data-tpl]');if(tp){openTemplate(tp.dataset.tpl);return}
    const tb=t.closest('[data-tb]');if(tb){tplBoard=tb.dataset.tb;renderView();return}const tc=t.closest('[data-tc]');if(tc){tplCat=tc.dataset.tc;renderView();return}
    const tr=t.closest('[data-try]');if(tr){$('#spPrompt').value=tr.dataset.try;generate();return}
    if(t.closest('#spGen')){generate();return}
    const so=t.closest('[data-sopen2]');if(so){const p=A.LS.get('efs_p_'+so.dataset.sopen2);if(p){A.loadProject(JSON.parse(p));showWB()}return}
    const sd=t.closest('[data-sdup2]');if(sd){const p=A.LS.get('efs_p_'+sd.dataset.sdup2);if(p){const o=JSON.parse(p);o.id=A.uid();o.name+=' (copy)';A.loadProject(o);A.saveNow();renderView()}return}
    const sx=t.closest('[data-sdel2]');if(sx){const id=sx.dataset.sdel2;if(sx.dataset.sure){A.LS.del('efs_p_'+id);A.LS.set('efs_list',JSON.stringify(A.listProjects().filter(x=>x.id!==id)));if(A.proj.id===id)A.loadProject(A.newProject());renderView()}else{sx.dataset.sure=1;sx.textContent='Tap again to delete'}return}
    // AI
    const am=t.closest('[data-aim]');if(am){mode2=am.dataset.aim;$$('[data-aim]').forEach(b=>b.classList.toggle('on',b===am));$('#spAIin').placeholder={learn:'Ask Electro to explain anything about this circuit…',chat:'Chat about electronics and code…',code:'Tell Electro how to change the code…',build:'Describe the circuit to build or what to change…'}[mode2];return}
    const ar=t.closest('[data-aretry]');if(ar){const c=chat(),k=+ar.dataset.aretry,q=c[k]&&c[k].retry;if(q){c.splice(Math.max(0,k-1),2);saveChat(c);askAI(q)}return}
    const ai=t.closest('[data-ai]');if(ai){if(ai.dataset.ai==='close')openAI(false);if(ai.dataset.ai==='new'){saveChat([]);renderChat()}return}
    if(t.closest('#spAIgo')){const i=$('#spAIin');const v=i.value;i.value='';askAI(v);return}
    const aq=t.closest('[data-aq]');if(aq){const q=aq.dataset.aq;if(/^Add|^Make/.test(q)){mode2=/^Make/.test(q)?'code':'build';$$('[data-aim]').forEach(b=>b.classList.toggle('on',b.dataset.aim===mode2))}else{mode2='learn';$$('[data-aim]').forEach(b=>b.classList.toggle('on',b.dataset.aim==='learn'))}askAI(q);return}
    const ap=t.closest('[data-aapply]');if(ap){applySpec(+ap.dataset.aapply,true);return}
    const au=t.closest('[data-aundo]');if(au){const c=chat();const m=c[+au.dataset.aundo];if(m&&m.prev){const p=JSON.parse(m.prev);A.loadProject(p);m.applied=false;saveChat(c);renderChat();A.toast('Previous circuit restored.')}return}
    const ac=t.closest('[data-acode]');if(ac){applyCode(+ac.dataset.acode);return}
    const auc=t.closest('[data-aucode]');if(auc){const c=chat();const m=c[+auc.dataset.aucode];if(m&&m.prevCode!=null){A.setCode(m.prevCode);m.applied=false;saveChat(c);renderChat()}return}
    // panes
    const pn=t.closest('[data-pane]');if(pn){const k=pn.dataset.pane;if(k==='close')$('#spPane').classList.remove('on');if(k==='print')window.print();
      if(k==='svg')A.download(A.safeName(A.proj.name)+'_schematic.svg',schematic().replace('<svg class="sp-sch"','<svg'),'image/svg+xml');
      if(k==='html')A.download(A.safeName(A.proj.name)+'_document.html','<!doctype html><meta charset="utf-8"><title>'+esc(A.proj.name)+'</title><style>'+css.split('/* workbench additions */')[0]+'body{padding:24px;background:#fff}.sp-noprint{display:none}</style>'+docHTML(),'text/html');return}
    // classroom
    const cl=t.closest('[data-cls]');if(cl){const k=cl.dataset.cls;
      if(k==='otp'){const em=$('#spLe').value.trim();const msg=$('#spLm');if(!/^\S+@\S+\.\S+$/.test(em)){msg.textContent='Enter a valid email address.';return}cl.disabled=true;msg.textContent='Sending code…';try{const j=await post({action:'otpStart',email:em});if(!j.ok)throw new Error(j.error||'Could not send the code.');$('#spL1').hidden=true;$('#spL2').hidden=false;msg.className='sp-msg sp-ok';msg.textContent='We sent a 6-digit code to '+em+'. Check your inbox (and spam).';$('#spL2').dataset.em=em;$('#spLc').focus()}catch(er){msg.className='sp-msg';msg.textContent=er.message}cl.disabled=false;return}
      if(k==='back'){$('#spL1').hidden=false;$('#spL2').hidden=true;return}
      if(k==='verify'){const em=$('#spL2').dataset.em,code=$('#spLc').value.trim();const msg=$('#spLm');cl.disabled=true;try{const j=await post({action:'otpVerify',email:em,code});if(!j.ok||!j.token)throw new Error(j.error||'That code did not work.');AUTH.set(j.token,j.email||em);renderShell();view='classroom';renderView()}catch(er){msg.className='sp-msg';msg.textContent=er.message}cl.disabled=false;return}
      if(k==='create'){const n=$('#spCn').value.trim();const msg=$('#spCm');if(!n){msg.textContent='Give the class a name.';return}cl.disabled=true;try{const j=await post({action:'clsCreate',name:n});if(!j.ok)throw new Error(j.error);openClass(j.id)}catch(er){msg.textContent=er.message;cl.disabled=false}return}
      if(k==='join'){const c=$('#spJc').value.trim().toUpperCase();const msg=$('#spJm');if(!c){msg.textContent='Enter the class code.';return}cl.disabled=true;try{const j=await post({action:'clsJoin',code:c});if(!j.ok)throw new Error(j.error);openClass(j.id)}catch(er){msg.textContent=er.message;cl.disabled=false}return}
      if(k==='assign'){const msg=$('#spAm');const title=$('#spAt').value.trim(),desc=$('#spAd').value.trim(),due=$('#spAdue').value.trim();if(!title){msg.textContent='Add a title.';return}if(due&&!/^\d{2}\/\d{2}\/\d{4}$/.test(due)){msg.textContent='Write the due date as DD/MM/YYYY.';return}
        cl.disabled=true;A.saveNow();try{const j=await post({action:'clsAssign',cls:curClass.cls.id,title,desc,due,project:JSON.stringify(A.proj)});if(!j.ok)throw new Error(j.error);openClass(curClass.cls.id)}catch(er){msg.textContent=er.message;cl.disabled=false}return}}
    const co=t.closest('[data-copen]');if(co){openClass(co.dataset.copen);return}
    const as=t.closest('[data-astart]');if(as){try{const j=await post({action:'clsStarter',id:as.dataset.astart});if(!j.ok)throw new Error(j.error);const p=JSON.parse(j.project);p.id=A.uid();p.name=j.title;p.assign=as.dataset.astart;A.loadProject(p);showWB();A.toast('Starter opened — build it, then submit from Classroom.')}catch(er){A.toast(er.message,1)}return}
    const sb=t.closest('[data-asub]');if(sb){sb.disabled=true;A.saveNow();try{const j=await post({action:'clsSubmit',id:sb.dataset.asub,project:JSON.stringify(A.proj)});if(!j.ok)throw new Error(j.error);A.toast('Submitted! Your teacher can now open and mark it.');openClass(curClass.cls.id)}catch(er){A.toast(er.message,1);sb.disabled=false}return}
    const ss=t.closest('[data-asubs]');if(ss){showSubs(ss.dataset.asubs);return}
    const s3=t.closest('[data-sopen3]');if(s3){try{const j=await post({action:'clsSubOpen',id:s3.dataset.sopen3});if(!j.ok)throw new Error(j.error);const p=JSON.parse(j.project);p.id=A.uid();p.name=j.email.split('@')[0]+' – '+(p.name||'submission');A.loadProject(p);showWB();A.toast('Opened '+j.email+'’s circuit (a copy — their work is not changed).')}catch(er){A.toast(er.message,1)}return}
    const mk=t.closest('[data-smark]');if(mk){const id=mk.dataset.smark;mk.disabled=true;try{const j=await post({action:'clsMark',id,marks:$('#spMk_'+id).value,feedback:$('#spFb_'+id).value});if(!j.ok)throw new Error(j.error);mk.textContent='Saved ✓'}catch(er){A.toast(er.message,1)}mk.disabled=false;return}
  },true);
  document.addEventListener('input',e=>{if(e.target.id==='spTq'){tplQ=e.target.value.toLowerCase();const pos=e.target.selectionStart;renderView();const q=$('#spTq');q.focus();q.setSelectionRange(pos,pos)}});
  document.addEventListener('keydown',e=>{if(e.target.id==='spPrompt'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();generate()}
    if(e.target.id==='spAIin'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();const v=e.target.value;e.target.value='';askAI(v)}});
}
function generate(){const q=($('#spPrompt')||{}).value||'';if(!q.trim()){$('#spPrompt').focus();return}const bd=$('#spBoard').value;
  const np=A.newProject(q.slice(0,50),bd||'uno');np.name=q.slice(0,48);A.loadProject(np);showWB();saveChat([]);mode2='build';openAI(true);$$('[data-aim]').forEach(b=>b.classList.toggle('on',b.dataset.aim==='build'));
  askAI(q+(bd?` (use the ${BOARD_NAMES[bd]})`:''),{mode:'build',board:bd,auto:true})}

/* =========================================================== boot */
const oldShow=window.EFSTUDIO.show.bind(window.EFSTUDIO);
let first=true;
window.EFSTUDIO.show=function(){oldShow();wire();if(first){first=false;const h=location.hash;if(!h.startsWith('#studio=')&&!/[?&]open=1/.test(location.search))showHome('home')}};
window.EFSTUDIO.home=showHome;window.EFSTUDIO.pro={openSpec,arrange,askAI,openTemplate,TPL};
})();

/* ---- Simplified toolbar: keep the essentials, tuck the rest into "More" ---- */
(function(){
  const css=document.createElement('style');css.textContent=`
  .wbr .sp-more{position:relative}
  .sp-menu{position:absolute;right:0;top:calc(100% + 6px);background:#fff;border:1px solid #E3EAF3;border-radius:12px;box-shadow:0 12px 30px rgba(11,42,85,.18);padding:6px;display:none;flex-direction:column;min-width:190px;z-index:500}
  .sp-menu.on{display:flex}
  .sp-menu .wbb{justify-content:flex-start;border:0!important;background:none!important;width:100%;text-align:left;padding:9px 12px!important;border-radius:8px}
  .sp-menu .wbb:hover{background:#F1F6FB!important}
  .sp-menu hr{border:0;border-top:1px solid #EEF2F7;margin:4px 0}
  #v-studio .wbbar .st-sep{display:none}`;
  document.head.appendChild(css);
  function go(){
    const r=document.querySelector('#stWB .wbr');if(!r||r.dataset.simple)return;
    const byTxt=t=>[...r.children].find(c=>c.textContent.trim()===t);
    const items=[document.getElementById('stProjects'),document.getElementById('stExamples'),'hr',byTxt('Schematic'),byTxt('Document'),document.getElementById('stShare'),'hr',document.getElementById('stSnd')];
    if(!items[3])return;
    r.dataset.simple=1;
    const wrap=document.createElement('span');wrap.className='sp-more';
    const btn=document.createElement('button');btn.className='wbb';btn.textContent='More ▾';btn.title='Projects, templates, schematic, document, share, sound';
    const m=document.createElement('div');m.className='sp-menu';
    items.forEach(x=>{if(x==='hr')m.appendChild(document.createElement('hr'));else if(x){m.appendChild(x);x.addEventListener('click',()=>m.classList.remove('on'))}});
    wrap.append(btn,m);
    const code=document.getElementById('stCodeBtn');r.insertBefore(wrap,code||null);
    btn.onclick=e=>{e.stopPropagation();m.classList.toggle('on')};
    document.addEventListener('click',e=>{if(!wrap.contains(e.target))m.classList.remove('on')});
  }
  setInterval(go,600);
})();
